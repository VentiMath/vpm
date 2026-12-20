"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ComponentContainer, Component, Provider } = require(
  process.env.VCLIENT_ENTRY || "../index.cjs",
);
const make = (factory, name = "demo") => new Component(name, factory, "PUBLIC");
test("requests preceding singleton registration share one service, including early observers", async () => {
  const c = new ComponentContainer("test"),
    p = c.getProvider("demo");
  const a = p.get("a"),
    b = p.get("b");
  let count = 0;
  const calls = [];
  const remove = p.onInit((v, id) => calls.push([v, id]), "a");
  const entry = make(() => ({ n: ++count }));
  c.addComponent(entry);
  const value = await a;
  assert.equal(value, await b);
  assert.equal(await p.get(), value);
  assert.equal(p.getImmediate({ identifier: "a" }), value);
  assert.deepEqual(calls, [[value, "[DEFAULT]"]]);
  assert.equal(count, 1);
  assert.equal(p.isInitialized("a"), true);
  remove();
  p.clearInstance("b");
  assert.equal(p.getImmediate().n, 2);
  assert.equal(calls.length, 1);
});
test("explicit initialization keeps distinct named clients, options and callbacks", async () => {
  const c = new ComponentContainer("app"),
    p = c.getProvider("demo"),
    log = [];
  const a = p.get("a"),
    b = p.get("b");
  assert.equal(a, p.get("a"));
  c.addComponent(
    make((owner, opts) => {
      assert.equal(owner, c);
      return { id: opts.instanceIdentifier };
    })
      .setMultipleInstances(true)
      .setInstantiationMode("EXPLICIT")
      .setInstanceCreatedCallback((_, key) => log.push("created " + key)),
  );
  assert.equal(p.getImmediate({ optional: true }), null);
  assert.throws(() => p.getImmediate(), /not available/);
  const off = p.onInit((value, key) => log.push(value.id + " " + key), "b");
  const opts = { region: 1 };
  const y = p.initialize({ instanceIdentifier: "b", options: opts });
  assert.equal(await b, y);
  assert.equal(p.getOptions("b"), opts);
  assert.equal(p.isInitialized("a"), false);
  assert.throws(() => p.initialize({ instanceIdentifier: "b" }), /already/);
  off();
  p.initialize({ instanceIdentifier: "a" });
  assert.equal((await a).id, "a");
  assert.deepEqual(log, ["b b", "created b", "created a"]);
  p.clearInstance("a");
  assert.equal(p.isInitialized("b"), true);
});
test(
  "a factory exception rejects every waiter and permits a later retry",
  { timeout: 2000 },
  async () => {
    const c = new ComponentContainer("app"),
      p = c.getProvider("demo"),
      bad = Error("failure");
    let calls = 0;
    const first = p.get(),
      second = p.get("unresolved");
    c.addComponent(
      make(() => {
        if (!calls++) throw bad;
        return "ready";
      }),
    );
    await Promise.all([
      assert.rejects(first, bad),
      assert.rejects(second, bad),
    ]);
    assert.equal(p.isInitialized(), false);
    assert.equal(await p.get(), "ready");
    assert.equal(calls, 2);
  },
);
test(
  "explicit failure reaches both synchronous and asynchronous callers",
  { timeout: 2000 },
  async () => {
    const c = new ComponentContainer("app"),
      p = c.getProvider("demo");
    c.addComponent(
      make(() => {
        throw Error("bad");
      }).setInstantiationMode("EXPLICIT"),
    );
    const waiting = p.get();
    assert.throws(() => p.initialize(), /bad/);
    await assert.rejects(waiting, /bad/);
  },
);
test("eager dependencies detect circular requests without poisoning later initialization", () => {
  const c = new ComponentContainer("app"),
    p = c.getProvider("demo");
  let recursive = true;
  c.addComponent(
    make(() => (recursive ? p.getImmediate() : false)).setInstantiationMode(
      "EAGER",
    ),
  );
  assert.throws(() => p.getImmediate(), /Circular/);
  assert.equal(p.getImmediate({ optional: true }), null);
  recursive = false;
  assert.equal(p.getImmediate(), false);
  assert.equal(p.isInitialized(), true);
});
test("instances are visible during initialization callbacks and broken observers are isolated", () => {
  const c = new ComponentContainer("app"),
    p = c.getProvider("demo");
  let seen;
  p.onInit(() => {
    throw Error("unrelated");
  });
  p.onInit((v) => {
    seen = p.getImmediate() === v;
  });
  c.addComponent(make(() => ({})).setInstantiationMode("EAGER"));
  assert.equal(seen, true);
  let key;
  const off = p.onInit((_, k) => {
    key = k;
  });
  assert.equal(key, "[DEFAULT]");
  off();
});
test("overwrites preserve pending providers and replace registered ones", async () => {
  const c = new ComponentContainer("app"),
    p = c.getProvider("demo");
  assert.ok(p instanceof Provider);
  assert.throws(() => p.initialize(), /not been registered/);
  assert.throws(() => p.setComponent(make(() => 1, "other")), /Mismatching/);
  c.addOrOverwriteComponent(make(() => 1));
  assert.equal(p, c.getProvider("demo"));
  assert.throws(() => c.addComponent(make(() => 2)), /registered/);
  c.addOrOverwriteComponent(make(() => 2));
  const replacement = c.getProvider("demo");
  assert.notEqual(p, replacement);
  assert.equal(await replacement.get(), 2);
  assert.deepEqual(c.getProviders(), [replacement]);
});
test("deletion awaits both cleanup APIs on every initialized instance", async () => {
  const c = new ComponentContainer("app"),
    p = c.getProvider("demo"),
    seen = [];
  c.addComponent(
    make((_, { instanceIdentifier: id }) => ({
      INTERNAL: { delete: () => seen.push("compat " + id) },
      async _delete() {
        await Promise.resolve();
        seen.push("sdk " + id);
      },
    })).setMultipleInstances(true),
  );
  await p.get("a");
  await p.get("b");
  await p.delete();
  assert.deepEqual(seen, ["compat a", "compat b", "sdk a", "sdk b"]);
});
