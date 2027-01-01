"use strict";
// One adapter per installation. Layers can leave in either order, and a
// subsequent owner of globalThis.fetch must never be overwritten at teardown.
let current;
let sequence = 0;
function install() {
  const base = globalThis.fetch;
  if (typeof base !== "function") throw new TypeError("Fetch is unavailable");
  const layers = new Set();
  async function dispatch(input, init) {
    if (!layers.size) return base.call(globalThis, input, init);
    const original = new Request(input, init);
    const { signal } = original;
    signal.throwIfAborted();
    const requestId = String(++sequence);
    const observers = Array.from(layers);
    // A resolver can read the body before declining. Reserve an untouched
    // branch for native fetch, including multipart and non-text payloads.
    const request = original.body ? original.clone() : original;
    let decision,
      finished = false;
    function decide(value) {
      if (decision || finished) throw new Error("Request already settled");
      decision = value;
    }
    const controller = {
      request,
      respondWith(response) {
        if (!(response instanceof Response))
          throw new TypeError("Expected a Response");
        decide({ response });
      },
      errorWith(error) {
        decide({ error });
      },
    };
    async function resolve() {
      for (const layer of observers) {
        for (const listener of layer.request) {
          await listener({ requestId, request, controller });
          if (decision || signal.aborted) break;
        }
        if (decision || signal.aborted) break;
      }
      finished = true;
      signal.throwIfAborted();
      if (decision && "error" in decision) throw decision.error;
      const mocked = !!decision;
      const response = mocked
        ? decision.response
        : await base.call(globalThis, original);
      if (response.type === "error") throw new TypeError("Failed to fetch");
      if (mocked && !response.url)
        Object.defineProperty(response, "url", {
          value: original.url,
          configurable: true,
        });
      for (const layer of observers) {
        for (const listener of layer.response) {
          await listener({
            requestId,
            request,
            response: response.clone(),
            isMockedResponse: mocked,
          });
        }
      }
      return response;
    }
    let abort;
    const cancelled = new Promise((_, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
    });
    try {
      return await Promise.race([resolve(), cancelled]);
    } finally {
      finished = true;
      signal.removeEventListener("abort", abort);
      if (request !== original && !request.bodyUsed)
        request.body.cancel().catch(() => {});
      if (!original.bodyUsed && original.body)
        original.body.cancel().catch(() => {});
    }
  }
  globalThis.fetch = dispatch;
  return { base, layers, dispatch };
}
class FetchInterceptor {
  constructor() {
    this.readyState = "INACTIVE";
    this.listeners = { request: new Set(), response: new Set() };
  }
  on(type, listener) {
    this.listeners[type].add(listener);
    return this;
  }
  off(type, listener) {
    this.listeners[type].delete(listener);
    return this;
  }
  removeAllListeners(type) {
    if (type) this.listeners[type].clear();
    else {
      this.listeners.request.clear();
      this.listeners.response.clear();
    }
    return this;
  }
  apply() {
    if (this.readyState === "APPLIED") return;
    if (!current || current.dispatch !== globalThis.fetch) current = install();
    this.host = current;
    // Pending dispatches keep this session's sets. Reusing the adapter
    // after dispose must not subscribe the next session to older requests.
    current.layers.add(this.listeners);
    this.readyState = "APPLIED";
  }
  dispose() {
    const host = this.host;
    if (!host) return;
    host.layers.delete(this.listeners);
    if (!host.layers.size) {
      if (globalThis.fetch === host.dispatch) globalThis.fetch = host.base;
      if (current === host) current = undefined;
    }
    this.host = undefined;
    this.readyState = "DISPOSED";
    this.removeAllListeners();
    this.listeners = { request: new Set(), response: new Set() };
  }
}
module.exports = { FetchInterceptor };
