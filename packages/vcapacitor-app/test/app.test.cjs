"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { App } = require(process.env.VCAP_APP_ENTRY || "../index.cjs");

test("server import, calls and cleanup require no DOM", async () => {
  assert.equal(globalThis.document, undefined);
  assert.deepEqual(await App.getLaunchUrl(), { url: "" });
  assert.deepEqual(await App.getState(), { isActive: true });
  await (await App.addListener("pause", () => {})).remove();
});
test("web native-only methods reject with a Capacitor error", async () => {
  for (const method of [
    "getInfo",
    "exitApp",
    "minimizeApp",
    "toggleBackButtonHandler",
    "toggleEdgeGestureHandler",
  ])
    await assert.rejects(App[method]({ enabled: false }), {
      code: "UNIMPLEMENTED",
      message: "Not implemented on web.",
    });
});
test("only live lifecycle subscriptions observe the document", async () => {
  const doc = (globalThis.document = new EventTarget());
  let active = 0;
  for (const [key, delta] of [
    ["addEventListener", 1],
    ["removeEventListener", -1],
  ]) {
    const original = doc[key].bind(doc);
    doc[key] = (type, fn) => {
      assert.equal(type, "visibilitychange");
      active += delta;
      original(type, fn);
    };
  }
  try {
    const states = [];
    const observe = (s) => states.push(s.isActive);
    const open = await App.addListener("appUrlOpen", () =>
      assert.fail("unexpected URL"),
    );
    assert.equal(active, 0);
    const a = await App.addListener("appStateChange", observe);
    const b = await App.addListener("appStateChange", observe);
    const c = await App.addListener("resume", () => states.push("resume"));
    assert.equal(active, 1);
    doc.hidden = true;
    doc.dispatchEvent(new Event("visibilitychange"));
    await a.remove();
    await a.remove();
    assert.equal(active, 1);
    doc.hidden = false;
    doc.dispatchEvent(new Event("visibilitychange"));
    assert.deepEqual(states, [false, false, true, "resume"]);
    await b.remove();
    assert.equal(active, 1);
    await c.remove();
    assert.equal(active, 0);
    await open.remove();
    const stale = await App.addListener("appStateChange", observe);
    await App.removeAllListeners();
    assert.equal(active, 0);
    const fresh = await App.addListener("appStateChange", observe);
    await stale.remove();
    assert.equal(active, 1);
    doc.dispatchEvent(new Event("visibilitychange"));
    assert.deepEqual(states, [false, false, true, "resume", true]);
    await fresh.remove();
    assert.equal(active, 0);
  } finally {
    await App.removeAllListeners();
    delete globalThis.document;
  }
});
