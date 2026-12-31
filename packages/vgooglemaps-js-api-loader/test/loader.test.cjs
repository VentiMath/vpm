"use strict";
const assert = require("node:assert/strict");
const { test, afterEach } = require("node:test");
const { Loader, setOptions, importLibrary } = require("../index.cjs");
const prior = globalThis.document;
afterEach(() => {
  if (prior) globalThis.document = prior;
  else delete globalThis.document;
});
function fixture() {
  const scripts = [],
    calls = [];
  const host = { setTimeout, clearTimeout };
  const doc = {
    defaultView: host,
    head: { appendChild: (tag) => scripts.push(tag) },
    createElement: () => ({
      remove() {
        scripts.splice(scripts.indexOf(this), 1);
      },
    }),
    getElementById: (id) => scripts.find((s) => s.id === id),
    querySelector: () => ({ nonce: "parent" }),
  };
  globalThis.document = doc;
  const ready = () => {
    const cb = new URL(scripts[0].src).searchParams.get("callback");
    host.google = {
      maps: {
        Map: class {},
        importLibrary(name) {
          calls.push(name);
          return { name };
        },
      },
    };
    host[cb]();
    assert.equal(cb in host, false);
  };
  return { scripts, calls, host, ready };
}
test("coalesce concurrent loads, snapshot options, forward URL parameters and reuse successful imports", async () => {
  const { scripts, calls, ready, host } = fixture();
  const config = {
    key: "a&b",
    mapIds: ["b", "a"],
    authReferrerPolicy: "origin",
    region: "CA",
    language: "fr",
    solutionChannel: "example",
    id: "google-map-script",
  };
  setOptions(config);
  const loader = new Loader(config);
  config.mapIds.push("c");
  const all = Promise.all([
    importLibrary("maps"),
    importLibrary("marker"),
    loader.load(),
    loader.importLibrary("maps"),
  ]);
  await Promise.resolve();
  assert.equal(scripts.length, 1);
  const script = scripts[0],
    params = new URL(script.src).searchParams;
  assert.equal(script.nonce, "parent");
  assert.equal(script.id, "google-map-script");
  for (const [key, value] of Object.entries({
    key: "a&b",
    map_ids: "a,b",
    auth_referrer_policy: "origin",
    region: "CA",
    language: "fr",
    solution_channel: "example",
    libraries: "maps,marker",
    loading: "async",
  }))
    assert.equal(params.get(key), value);
  ready();
  const [maps, marker, google, again] = await all;
  assert.equal(maps, again);
  assert.equal(marker.name, "marker");
  assert.equal(google, host.google);
  assert.equal(await importLibrary("maps"), maps);
  assert.deepEqual(calls, ["maps", "marker"]);
});
test("a failed script settles all callers, removes its callback and permits retry", async () => {
  const { scripts, host, ready } = fixture();
  const loader = new Loader({ apiKey: "test", nonce: "mine" });
  const pending = Promise.allSettled([
    loader.load(),
    loader.importLibrary("marker"),
  ]);
  await Promise.resolve();
  const script = scripts[0],
    cb = new URL(script.src).searchParams.get("callback");
  assert.equal(script.nonce, "mine");
  script.onerror();
  assert.deepEqual(
    (await pending).map((x) => x.status),
    ["rejected", "rejected"],
  );
  assert.equal(cb in host, false);
  assert.equal(scripts.length, 0);
  const next = loader.load();
  await Promise.resolve();
  ready();
  assert.equal(await next, host.google);
});
test("conflicting callers cannot change credentials or see either key in an error", async () => {
  const { scripts, ready } = fixture();
  const pending = new Loader({ apiKey: "FIRST_KEY" }).load();
  await assert.rejects(
    new Loader({ apiKey: "SECOND_KEY" }).load(),
    (error) =>
      /different options/.test(error.message) && !/KEY/.test(error.message),
  );
  assert.equal(scripts.length, 1);
  ready();
  await pending;
});
test("adopt a preloaded library, retry a failed import and isolate documents", async () => {
  const a = fixture();
  let tries = 0;
  a.host.google = {
    maps: {
      importLibrary() {
        if (!tries++) throw Error("temporary");
        return "ok";
      },
    },
  };
  const l = new Loader({ apiKey: "a" });
  await assert.rejects(l.load(), /temporary/);
  assert.equal(await l.importLibrary("maps"), "ok");
  assert.equal(a.scripts.length, 0);
  const b = fixture();
  b.host.google = { maps: { Map: class {} } };
  assert.equal(await l.load(), b.host.google);
  assert.equal(b.scripts.length, 0);
});
test("no DOM or key, invalid names, reserved ids and stalled callbacks reject cleanly", async () => {
  delete globalThis.document;
  await assert.rejects(importLibrary("maps"), /document/);
  const { scripts, host } = fixture();
  await assert.rejects(importLibrary("bad,comma"), /library name/);
  await assert.rejects(importLibrary("maps"), /key/);
  scripts.push({ id: "taken" });
  await assert.rejects(
    new Loader({ apiKey: "test", id: "taken" }).load(),
    /in use/,
  );
  let expire;
  host.setTimeout = (fn) => {
    expire = fn;
  };
  const pending = new Loader({ apiKey: "test" }).load();
  await Promise.resolve();
  expire();
  await assert.rejects(pending, /initialize/);
  assert.equal(scripts.length, 1);
});
test("repeat load reuses a successful promise only in the same document", async () => {
  const a = fixture(),
    loader = new Loader({ apiKey: "sample" });
  const result = loader.load();
  assert.equal(loader.load(), result);
  await Promise.resolve();
  a.ready();
  await result;
  assert.equal(loader.load(), result);
  const b = fixture();
  const next = loader.load();
  assert.notEqual(next, result);
  await Promise.resolve();
  b.ready();
  assert.equal(await next, b.host.google);
});
