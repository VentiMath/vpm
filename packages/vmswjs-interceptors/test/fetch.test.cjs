"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const { FetchInterceptor } = require("vmswjs-interceptors/fetch");
const { getCleanUrl } = require("vmswjs-interceptors");
const url =
  "https://fixture.invalid/api/mock/rows/hello%2Fworld?sort=title#end";
async function fixture(fn) {
  const saved = globalThis.fetch;
  const original = async (request) =>
    new Response(request.body ? await request.text() : "native");
  const layer = new FetchInterceptor();
  globalThis.fetch = original;
  try {
    layer.apply();
    await fn(layer, original);
  } finally {
    layer.dispose();
    globalThis.fetch = saved;
  }
}
test("module surfaces and untouched encoded path", async () => {
  assert.equal((await import("vmswjs-interceptors")).getCleanUrl, getCleanUrl);
  assert.equal(
    (await import("vmswjs-interceptors/fetch")).FetchInterceptor,
    FetchInterceptor,
  );
  const parsed = new URL(url);
  assert.equal(getCleanUrl(parsed, false), "/api/mock/rows/hello%2Fworld");
  assert.equal(getCleanUrl(parsed), url.split("?")[0]);
  assert.equal(parsed.href, url);
});
test("declining after a body read preserves the body for the server", () =>
  fixture(async (adapter) => {
    const seen = [];
    adapter.on("request", async ({ request }) => {
      seen.push(await request.text());
    });
    adapter.on("response", async ({ isMockedResponse, response }) => {
      assert.equal(isMockedResponse, false);
      seen.push(await response.text());
    });
    assert.equal(
      await (await fetch(url, { method: "POST", body: "内容" })).text(),
      "内容",
    );
    assert.deepEqual(seen, ["内容", "内容"]);
  }));
test("a mocked response has the request URL and an independently readable observation", () =>
  fixture(async (adapter) => {
    let observed;
    adapter.on("request", ({ controller }) => {
      controller.respondWith(Response.json({ ok: true }, { status: 201 }));
      assert.throws(() => controller.respondWith(new Response()), /settled/);
    });
    adapter.on("response", async ({ response, isMockedResponse }) => {
      assert.ok(isMockedResponse);
      observed = await response.json();
    });
    const response = await fetch(url);
    assert.equal(response.status, 201);
    assert.equal(response.url, url);
    assert.deepEqual(await response.json(), observed);
  }));
test("abort before dispatch and during an unresolved handler", () =>
  fixture(async (adapter) => {
    const control = new AbortController();
    let invoked = 0;
    adapter.on("request", () => {
      invoked++;
      return new Promise(() => {});
    });
    await assert.rejects(fetch(url, { signal: AbortSignal.abort() }), {
      name: "AbortError",
    });
    const pending = fetch(url, { signal: control.signal });
    control.abort(new Error("left page"));
    await assert.rejects(pending, /left page/);
    assert.equal(invoked, 1);
  }));
test("concurrent reads have independent resolver state", () =>
  fixture(async (adapter) => {
    const ids = new Set();
    adapter.on("request", async ({ request, requestId, controller }) => {
      ids.add(requestId);
      const body = await request.text();
      controller.respondWith(new Response(body));
    });
    const values = Array.from({ length: 32 }, (_, i) => String(i));
    assert.deepEqual(
      await Promise.all(
        values.map(async (body) =>
          (await fetch(url, { method: "PUT", body })).text(),
        ),
      ),
      values,
    );
    assert.equal(ids.size, 32);
  }));
test("nested installation restores only a wrapper it owns", () =>
  fixture(async (one, original) => {
    const other = new FetchInterceptor();
    const dispatch = fetch;
    one.apply();
    other.apply();
    assert.equal(fetch, dispatch);
    one.dispose();
    assert.equal(fetch, dispatch);
    other.dispose();
    assert.equal(fetch, original);
    other.apply();
    globalThis.fetch = async () => new Response("later");
    other.dispose();
    assert.equal(await (await fetch(url)).text(), "later");
  }));
test("errors and listener removal never leak to a later request", () =>
  fixture(async (adapter) => {
    const fail = ({ controller }) => controller.errorWith(new Error("failed"));
    adapter.on("request", fail);
    await assert.rejects(fetch(url), /failed/);
    adapter.off("request", fail);
    assert.equal(await (await fetch(url)).text(), "native");
  }));

test("reapplying an interceptor cannot take over a pending request", () =>
  fixture(async (adapter) => {
    let resume;
    const wait = new Promise((resolve) => {
      resume = resolve;
    });
    adapter.on("request", () => wait);
    const pending = fetch(url);
    adapter.dispose();
    const observed = [];
    adapter.on("request", ({ controller }) =>
      controller.respondWith(new Response("new session")),
    );
    adapter.on("response", ({ request }) => {
      observed.push(request.url);
    });
    adapter.apply();
    resume();
    assert.equal(await (await pending).text(), "native");
    assert.deepEqual(observed, []);
    assert.equal(await (await fetch(url)).text(), "new session");
    assert.equal(observed.length, 1);
  }));
