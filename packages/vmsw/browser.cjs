"use strict";
const { FetchInterceptor } = require("vmswjs-interceptors/fetch");
const { router, HttpResponse } = require("./routes.cjs");

function inScope(url) {
  const target = new URL(url);
  return (
    target.origin === location.origin &&
    target.pathname.startsWith("/api/mock/")
  );
}
function fallback(resolve, signal) {
  const layer = new FetchInterceptor();
  layer.on("request", async ({ request, controller, requestId }) => {
    if (!inScope(request.url)) return;
    const response = await resolve(request, requestId);
    if (response) controller.respondWith(response);
  });
  layer.apply();
  signal.addEventListener("abort", () => layer.dispose(), { once: true });
}

// Keep page-side handlers and their state in the page. Only structured-clone
// data crosses the worker boundary. The worker keeps its original Request.
async function answer(port, data, resolve, signal) {
  let message = { type: "PASSTHROUGH" };
  try {
    if (!signal.aborted && inScope(data.url)) {
      const body =
        data.method === "GET" || data.method === "HEAD" ? undefined : data.body;
      const request = new Request(data.url, {
        headers: data.headers,
        method: data.method,
        body,
        credentials: data.credentials,
        signal,
      });
      const response = await resolve(request, data.id);
      if (response) {
        const { status, statusText, headers } = response;
        const payload = response.body ? await response.arrayBuffer() : null;
        message = {
          type: "MOCK_RESPONSE",
          data: {
            status,
            statusText,
            headers: Array.from(headers),
            body: payload,
          },
        };
      }
    }
  } catch {
    // A failed resolver must never silently send a mock write to the server.
    message = {
      type: "MOCK_RESPONSE",
      data: { status: 500, statusText: "Internal Server Error", body: null },
    };
  }
  try {
    port.postMessage(message, message.data?.body ? [message.data.body] : []);
  } finally {
    port.close();
  }
}
function waitForControl(container, registration, url, signal) {
  return new Promise((ok, fail) => {
    const worker = [
      registration.installing,
      registration.waiting,
      registration.active,
    ].find((w) => w?.scriptURL === url);
    if (!worker) {
      fail(new Error("Mock script missing from registration"));
      return;
    }
    function check() {
      if (
        worker.state !== "redundant" &&
        !(worker.state === "activated" && container.controller === worker) &&
        !signal.aborted
      )
        return;
      worker.removeEventListener("statechange", check);
      container.removeEventListener("controllerchange", check);
      signal.removeEventListener("abort", check);
      if (signal.aborted) fail(signal.reason);
      else if (worker.state === "redundant")
        fail(new Error("Mock worker was replaced during startup"));
      else ok(worker);
    }
    worker.addEventListener("statechange", check);
    container.addEventListener("controllerchange", check);
    signal.addEventListener("abort", check);
    check();
  });
}
async function connect(container, options, resolve, signal) {
  const url = new URL(options?.url ?? "/mockServiceWorker.js", location.href);
  if (url.origin !== location.origin)
    throw new TypeError("Mock worker must be same-origin");
  // A platform registration can outlive a stop or a failed startup.
  // The late result must neither activate a worker nor block the next start.
  const registration = await new Promise((ok, fail) => {
    const cancelled = () => fail(signal.reason);
    signal.addEventListener("abort", cancelled, { once: true });
    Promise.resolve(container.register(url.href, options?.options))
      .then(ok, fail)
      .finally(() => signal.removeEventListener("abort", cancelled));
  });
  signal.throwIfAborted();
  const worker = await waitForControl(
    container,
    registration,
    url.href,
    signal,
  );
  await new Promise((ok, fail) => {
    const onMessage = (event) => {
      if (event.source !== worker) return;
      const port = event.ports[0];
      const data = event.data;
      if (data?.type === "MOCKING_ENABLED") {
        port?.close();
        ok();
      } else if (data?.type === "REQUEST" && port) {
        void answer(port, data.payload, resolve, signal);
      } else if (
        data?.type === "RESPONSE" ||
        data?.type === "KEEPALIVE_RESPONSE"
      )
        port?.close();
    };
    const pulse = setInterval(
      () => worker.postMessage("KEEPALIVE_REQUEST"),
      5000,
    );
    // Reassert activation after a page comes back from the back/forward cache.
    globalThis.addEventListener?.(
      "pageshow",
      (event) => {
        if (event.persisted) worker.postMessage("MOCK_ACTIVATE");
      },
      { signal },
    );
    container.addEventListener("message", onMessage);
    signal.addEventListener(
      "abort",
      () => {
        clearInterval(pulse);
        container.removeEventListener("message", onMessage);
        worker.postMessage("MOCK_DEACTIVATE");
        fail(signal.reason);
      },
      { once: true },
    );
    worker.postMessage("MOCK_ACTIVATE");
  });
  return registration;
}
function setupWorker(...handlers) {
  const dispatch = router(handlers);
  async function resolve(request, id) {
    try {
      return await dispatch(request, id);
    } catch {
      return HttpResponse.json(
        { message: "Mock handler failed" },
        { status: 500 },
      );
    }
  }
  let session;
  function stop() {
    const pending = session;
    session = undefined;
    pending?.control.abort();
  }
  function start(options = {}) {
    if (session) return session.ready;
    if (
      options.onUnhandledRequest !== undefined &&
      options.onUnhandledRequest !== "bypass"
    )
      return Promise.reject(new TypeError("Only bypass mode is supported"));
    const control = new AbortController(),
      signal = control.signal;
    const active = { control };
    session = active;
    const deadline = setTimeout(
      () => control.abort(new Error("Timed out activating the mock worker")),
      10000,
    );
    active.ready = (async () => {
      const container = globalThis.navigator?.serviceWorker;
      if (!container) return fallback(resolve, signal);
      return connect(container, options.serviceWorker, resolve, signal);
    })()
      .then((reg) => {
        signal.throwIfAborted();
        globalThis.addEventListener?.(
          "pagehide",
          (event) => {
            if (!event.persisted) stop();
          },
          { signal },
        );
        return reg;
      })
      .catch((error) => {
        if (session === active) stop();
        throw error;
      })
      .finally(() => clearTimeout(deadline));
    return active.ready;
  }
  return { start, stop };
}
module.exports = { setupWorker };
