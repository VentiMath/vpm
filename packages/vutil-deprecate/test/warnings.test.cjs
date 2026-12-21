"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const wrap = require("vutil-deprecate/browser");

function run(fn) {
  const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const { warn, trace } = console;
  const flags = Object.create(null),
    events = [];
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: flags,
  });
  console.warn = (message) => events.push(["warn", message]);
  console.trace = (message) => events.push(["trace", message]);
  try {
    fn(flags, events);
  } finally {
    if (storage) Object.defineProperty(globalThis, "localStorage", storage);
    else delete globalThis.localStorage;
    Object.assign(console, { warn, trace });
  }
}

test("root and node subpath share the runtime's deprecator", async () => {
  const host = require("node:util").deprecate;
  assert.equal(require("vutil-deprecate"), host);
  assert.equal(require("vutil-deprecate/node"), host);
  assert.equal((await import("vutil-deprecate")).default, host);
  assert.equal((await import("vutil-deprecate/browser")).default, wrap);
});

test("each wrapper reports once and preserves results and receivers", () =>
  run((flags, events) => {
    function add(a, b) {
      return this.offset + a + b;
    }
    const receiver = {
      offset: 10,
      one: wrap(add, "old"),
      two: wrap(add, "old"),
    };
    assert.deepEqual(events, []);
    assert.equal(receiver.one(1, 2), 13);
    flags.traceDeprecation = "tRuE";
    assert.equal(receiver.one(1, 3), 14);
    assert.equal(receiver.two(3, 4), 17);
    assert.deepEqual(events, [
      ["warn", "old"],
      ["trace", "old"],
    ]);
  }));

test("noDeprecation is decided at registration, throw is retried before trace", () =>
  run((flags, events) => {
    let calls = 0;
    const fn = () => ++calls;
    flags.noDeprecation = "TRUE";
    const off = wrap(fn, "gone");
    assert.equal(off, fn);
    flags.noDeprecation = "1";
    const active = wrap(fn, "stop");
    flags.noDeprecation =
      flags.throwDeprecation =
      flags.traceDeprecation =
        "true";
    for (let i = 0; i < 2; i++) assert.throws(active, /^Error: stop$/);
    assert.equal(calls, 0);
    assert.equal(off(), 1);
    flags.throwDeprecation = "false";
    assert.equal(active(), 2);
    flags.throwDeprecation = "true";
    assert.equal(active(), 3);
    assert.deepEqual(events, [["trace", "stop"]]);
  }));

test("blocked storage and blocked preference reads fall back to one warning", () =>
  run((flags, events) => {
    function denied() {
      throw new Error("blocked");
    }
    Object.defineProperty(flags, "throwDeprecation", { get: denied });
    assert.equal(wrap(() => 42, "getter")(), 42);
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: denied,
    });
    const old = wrap(() => 42, "storage");
    old();
    old();
    assert.deepEqual(events, [
      ["warn", "getter"],
      ["warn", "storage"],
    ]);
  }));

test("reporters can reenter and caller errors propagate unchanged", () =>
  run(() => {
    const error = new Error("caller's error");
    let reports = 0,
      calls = 0;
    const old = wrap(() => {
      calls++;
      throw error;
    }, "old");
    console.warn = () => {
      if (++reports === 1) assert.throws(old, (e) => e === error);
    };
    assert.throws(old, (e) => e === error);
    assert.deepEqual([reports, calls], [1, 2]);
  }));

test("wrapped classes preserve construction and derived prototypes", () =>
  run((flags, events) => {
    class Box {
      constructor(value) {
        this.value = value;
        this.type = new.target;
      }
    }
    const Legacy = wrap(Box, "new box");
    class Sub extends Legacy {}
    const box = new Legacy(1),
      sub = new Sub(2);
    assert.ok(
      box instanceof Box &&
        box instanceof Legacy &&
        sub instanceof Sub &&
        sub instanceof Box,
    );
    assert.equal(box.type, Box);
    assert.equal(sub.type, Sub);
    assert.equal(sub.value, 2);
    assert.deepEqual(events, [["warn", "new box"]]);
  }));
