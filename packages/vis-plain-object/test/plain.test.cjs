"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const plain = require("vis-plain-object");

test("callable import and require entry points share the predicate", async () => {
  assert.equal((await import("vis-plain-object")).default, plain);
});

test("ordinary options include inherited records and frozen preset data", () => {
  for (const value of [
    {},
    Object.create({ cache: false }),
    Object.create(Object.prototype),
    new Object(),
    Object.freeze({ presets: [[]] }),
    Object.seal({ toString: false, hasOwnProperty: null }),
    { constructor: Object },
    { isPrototypeOf: "not a function" },
  ])
    assert.equal(plain(value), true);
});

test("2.x uses the Object constructor for copies and excludes dictionaries", () => {
  for (const value of [
    null,
    undefined,
    false,
    2,
    2n,
    "a",
    Symbol(),
    () => {},
    arguments,
    [],
    Object.create(null),
    new Date(),
    new Error(),
    new Set(),
    new Map(),
    /x/g,
    new Uint8Array(2),
    Object(1),
    Object(false),
    Promise.resolve(),
    new (class Config {})(),
    { constructor: undefined },
    { constructor: "Object" },
    { constructor: () => {} },
    { [Symbol.toStringTag]: "Other" },
  ])
    assert.equal(plain(value), false);
});

test("constructor and tag getters are not run", () => {
  const get = () => {
    throw Error("unexpected getter");
  };
  for (const key of ["constructor", Symbol.toStringTag]) {
    const target = Object.defineProperty({}, key, { get });
    assert.equal(plain(target), false);
    assert.equal(plain(Object.create(target)), false);
  }
  assert.equal(plain(Object.defineProperty({}, "plugins", { get })), true);
});

test("supports another realm without trusting constructor names", () => {
  const values = runInNewContext(
    "[{},Object.create({}),Object.create(null),[],new (class C {})(),new Date(),Object.freeze({})]",
  );
  assert.deepEqual(Array.from(values, plain), [
    true,
    true,
    false,
    false,
    false,
    false,
    true,
  ]);
  const impostor = function Object() {};
  impostor.prototype.isPrototypeOf = function () {
    return true;
  };
  impostor.toString = () => Object.toString();
  assert.equal(plain(new impostor()), false);
  assert.equal(plain({ constructor: impostor }), false);
  assert.equal(plain({ constructor: Object.bind(null) }), false);
  const foreignBound = runInNewContext("Object.bind(null, [])");
  assert.equal(plain({ constructor: foreignBound }), false);
});

test("proxies cannot redirect the new expression or create a prototype loop", () => {
  const trap = () => {
    throw Error("trap");
  };
  const value = new Proxy({}, { get: trap, getPrototypeOf: trap, has: trap });
  assert.equal(plain(value), false);
  assert.equal(
    plain({ constructor: new Proxy(Object, { construct: trap }) }),
    false,
  );
  const pair = Proxy.revocable({}, {});
  pair.revoke();
  assert.equal(plain(pair.proxy), false);
  const loop = new Proxy(
    {},
    {
      getPrototypeOf() {
        return loop;
      },
    },
  );
  assert.equal(plain(Object.create(loop)), false);
});
