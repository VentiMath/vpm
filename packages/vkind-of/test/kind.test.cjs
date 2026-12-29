"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const kind = require("vkind-of");

test("entry points agree", async () => {
  assert.equal((await import("vkind-of")).default, kind);
});

test("option bags, callbacks, generators and primitives", () => {
  const values = [
    null,
    undefined,
    0,
    NaN,
    "",
    true,
    5n,
    Symbol(),
    Object.create(null),
    new (class Preset {})(),
    class Transform {},
    () => {},
    async () => {},
    function* () {},
    (function* () {})(),
    async function* () {},
    (async function* () {})(),
    arguments,
  ];
  assert.deepEqual(values.map(kind), [
    "null",
    "undefined",
    "number",
    "number",
    "string",
    "boolean",
    "bigint",
    "symbol",
    "object",
    "object",
    "function",
    "function",
    "function",
    "generatorfunction",
    "generator",
    "function",
    "generator",
    "arguments",
  ]);
  for (const x of [false, "x", 2, 5n, Symbol()])
    assert.equal(kind(Object(x)), typeof x);
});

test("custom fields cannot select an unrelated clone routine", () => {
  const trap = () => {
    throw Error("unexpected read");
  };
  const opts = Object.create(null);
  for (const key of [
    "name",
    "constructor",
    "then",
    "copy",
    "next",
    "throw",
    "callee",
    Symbol.toStringTag,
  ])
    Object.defineProperty(opts, key, { get: trap });
  assert.equal(kind(opts), "object");
  assert.equal(kind({ callee() {}, length: 1 }), "object");
  assert.equal(kind({ next() {}, throw() {}, return() {} }), "object");
  assert.equal(
    kind({
      copy() {},
      constructor: {
        isBuffer() {
          return true;
        },
      },
    }),
    "object",
  );
  assert.equal(kind({ [Symbol.toStringTag]: "RegExp" }), "object");
  const fn = () => {};
  Object.defineProperty(fn, "constructor", { get: trap });
  assert.equal(kind(fn), "function");
});

test("regular expressions, dates and collections retain their brands across realms", () => {
  const list = runInNewContext(
    "[{}, [], /lib/g, new Date(), new Error(), new Map(), new Set(), new WeakSet(), new WeakMap(), Promise.resolve(), new Uint32Array(3), new DataView(new ArrayBuffer(3))]",
  );
  const labels = [
    "object",
    "array",
    "regexp",
    "date",
    "error",
    "map",
    "set",
    "weakset",
    "weakmap",
    "promise",
    "uint32array",
    "dataview",
  ];
  assert.deepEqual(Array.from(list, kind), labels);
  for (const value of list)
    Object.defineProperty(value, Symbol.toStringTag, {
      get() {
        throw Error("tag");
      },
    });
  assert.deepEqual(Array.from(list, kind), labels);
});

test("binary views use the element type, including subclasses", () => {
  for (const C of [
    Int8Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt64Array,
    BigUint64Array,
    ...(globalThis.Float16Array ? [Float16Array] : []),
  ]) {
    class View extends C {}
    const view = new View(2);
    Object.defineProperty(view, Symbol.toStringTag, { value: "Map" });
    assert.equal(kind(view), C.name.toLowerCase());
  }
  assert.deepEqual(
    [
      Buffer.from([42]),
      new ArrayBuffer(2),
      new SharedArrayBuffer(2),
      new DataView(new ArrayBuffer(2)),
    ].map(kind),
    ["buffer", "arraybuffer", "sharedarraybuffer", "dataview"],
  );
});

test("classification leaves iterator state and RegExp position intact", () => {
  const values = [
    [1].values(),
    "a"[Symbol.iterator](),
    new Set([2]).keys(),
    new Map([[3, 4]]).values(),
  ];
  assert.deepEqual(values.map(kind), [
    "arrayiterator",
    "stringiterator",
    "setiterator",
    "mapiterator",
  ]);
  assert.deepEqual(
    values.map((i) => i.next().value),
    [1, "a", 2, 4],
  );
  const pattern = /skip/gy;
  pattern.lastIndex = 9;
  assert.equal(kind(pattern), "regexp");
  assert.equal(pattern.lastIndex, 9);
});
