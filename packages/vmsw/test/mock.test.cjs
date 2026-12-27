"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const { http, HttpResponse, matchRequestUrl } = require("vmsw");
const { setupWorker } = require("vmsw/browser");
const base = "https://dev.example:8080";
function environment(container) {
  const entries = ["location", "navigator"].map((key) => [
    key,
    Object.getOwnPropertyDescriptor(globalThis, key),
  ]);
  Object.defineProperty(globalThis, "location", {
    value: new URL(base + "/index"),
    configurable: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    value: { serviceWorker: container },
    configurable: true,
  });
  return () => {
    for (const [key, descriptor] of entries) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
}
test("CJS, ESM and worker entry", async () => {
  assert.equal((await import("vmsw")).http, http);
  assert.equal((await import("vmsw/browser")).setupWorker, setupWorker);
  assert.match(
    require.resolve("vmsw/mockServiceWorker.js"),
    /mockServiceWorker\.js$/,
  );
});
test("named segments decode exactly once and exclude search and hash", () => {
  const template = "/api/mock/item/:id";
  const url = new URL(base + "/api/mock/item/a%2Fb%252F/?id=other#view");
  assert.equal(matchRequestUrl(url, template, base).params.id, "a/b%2F");
  assert.equal(
    matchRequestUrl(url, template, "https://elsewhere.example").matches,
    false,
  );
  assert.equal(matchRequestUrl(url, base + template).matches, true);
  assert.equal(
    matchRequestUrl(new URL(base + "/api/mock/items"), template, base).matches,
    false,
  );
  assert.throws(() => http.get("/api/mock/*", () => {}), TypeError);
  assert.throws(() => http.get("/:id/:id", () => {}), TypeError);
});
test("JSON byte length, requested headers and reason phrases", async () => {
  const response = HttpResponse.json(
    { label: "✓" },
    { status: 201, headers: { "X-Label": "test" } },
  );
  assert.equal(
    response.headers.get("content-length"),
    String(new TextEncoder().encode(JSON.stringify({ label: "✓" })).length),
  );
  assert.equal(response.statusText, "Created");
  assert.equal(response.headers.get("content-type"), "application/json");
  assert.equal(response.headers.get("x-label"), "test");
  assert.deepEqual(await response.json(), { label: "✓" });
  const empty = HttpResponse.json(undefined);
  assert.equal(await empty.text(), "");
  assert.equal(empty.headers.get("content-length"), "0");
});
test("handler receives the original headers, method, query, parameters and body", async () => {
  const handler = http.put(
    "/api/mock/t/:id",
    async ({ request, requestId, params }) => {
      assert.equal(requestId, "r");
      assert.equal(request.headers.get("x-item"), "abc");
      assert.equal(new URL(request.url).search, "?sort=a");
      return HttpResponse.json([params.id, await request.json()]);
    },
  );
  const request = new Request(base + "/api/mock/t/3?sort=a", {
    method: "PUT",
    headers: { "x-item": "abc" },
    body: "[1,2]",
  });
  const args = {
    request,
    requestId: "r",
    resolutionContext: { baseUrl: base },
  };
  const output = await handler.run(args);
  assert.deepEqual(await output.response.json(), ["3", [1, 2]]);
  assert.equal(
    await handler.run({ ...args, request: new Request(request.url) }),
    null,
  );
});
test("fallback preserves order, handles errors and only answers same-origin mock routes", async () => {
  const restore = environment();
  const saved = globalThis.fetch;
  let count = 0;
  const native = async () => {
    count++;
    return new Response("network");
  };
  globalThis.fetch = native;
  const worker = setupWorker(
    http.get("/api/mock/item/:id", () => {}),
    http.get("/api/mock/item/:id", ({ params }) =>
      HttpResponse.json(params.id),
    ),
    http.get("/api/mock/item/x", () => HttpResponse.json("later")),
    http.post("/api/mock/write", () => {
      throw Error("private detail");
    }),
    http.get("/other", () => HttpResponse.json("outside")),
  );
  try {
    const boot = worker.start();
    assert.equal(worker.start(), boot);
    await boot;
    assert.equal(await (await fetch(base + "/api/mock/item/x")).json(), "x");
    const failed = await fetch(base + "/api/mock/write", {
      method: "POST",
      body: "input",
    });
    assert.equal(failed.status, 500);
    assert.doesNotMatch(await failed.text(), /private detail/);
    for (const url of [
      base + "/api/mock/absent",
      base + "/other",
      "https://other.example/api/mock/item/x",
    ])
      assert.equal(await (await fetch(url)).text(), "network");
    assert.equal(count, 3);
    worker.stop();
    worker.stop();
    assert.equal(globalThis.fetch, native);
    await worker.start();
    assert.equal(await (await fetch(base + "/api/mock/item/y")).json(), "y");
  } finally {
    worker.stop();
    globalThis.fetch = saved;
    restore();
  }
});
test("stop cancels a pending registration and a failed start permits retry", async () => {
  let finish;
  const late = new Promise((ok) => {
    finish = ok;
  });
  let starts = 0;
  const restore = environment({
    register() {
      starts++;
      if (starts === 1) return late;
      return Promise.reject(new Error("retry"));
    },
  });
  const worker = setupWorker();
  try {
    await assert.rejects(
      worker.start({
        serviceWorker: { url: "https://other.example/mockServiceWorker.js" },
      }),
      /same-origin/,
    );
    const starting = worker.start();
    worker.stop();
    await assert.rejects(starting, { name: "AbortError" });
    await assert.rejects(worker.start(), /retry/);
    finish({});
    assert.equal(starts, 2);
  } finally {
    worker.stop();
    restore();
  }
});
