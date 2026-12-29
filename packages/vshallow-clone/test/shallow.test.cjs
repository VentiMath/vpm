"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const clone = require("vshallow-clone");

test("the same function handles both entry points, primitives and callbacks", async () => {
  assert.equal((await import("vshallow-clone")).default, clone);
  const token = Symbol("preset");
  for (const x of [
    null,
    undefined,
    true,
    0,
    -0,
    NaN,
    3n,
    "type",
    token,
    () => {},
    class Plugin {},
    async function* () {},
  ])
    assert.equal(clone(x), x);
  const wrapper = Object(token),
    result = clone(wrapper);
  assert.notEqual(result, wrapper);
  assert.equal(result.valueOf(), token);
});

test("only enumerable own fields are read once, including symbols and __proto__", () => {
  let calls = 0;
  const shared = { node: true },
    token = Symbol();
  const obj = Object.create({ inherited: false });
  Object.defineProperties(obj, {
    hidden: { value: "hidden" },
    target: {
      get() {
        calls++;
        return shared;
      },
      enumerable: true,
    },
    ["__proto__"]: { value: shared, enumerable: true },
    [token]: { value: shared, enumerable: true },
  });
  const out = clone(obj);
  assert.equal(calls, 1);
  assert.deepEqual(Reflect.ownKeys(out), ["target", "__proto__", token]);
  assert.equal(Object.getPrototypeOf(out), Object.prototype);
  for (const key of Reflect.ownKeys(out)) assert.equal(out[key], shared);
  out.target = null;
  assert.equal(obj.target, shared);
});

test("preset arrays keep holes, references and explicit undefined entries", () => {
  const plugin = () => {},
    opts = { node: true };
  const input = [plugin, , opts, undefined];
  const result = clone(input);
  assert.notEqual(input, result);
  assert.deepEqual(result, input);
  assert.equal(result[2], opts);
  const large = new Array(1000000);
  large[999999] = opts;
  large["01"] = 12;
  const sparse = clone(large);
  assert.equal(sparse.length, large.length);
  assert.deepEqual(Object.keys(sparse), ["999999"]);
  assert.equal(sparse[999999], opts);
});

test("ignore patterns have independent match state, including in another realm", () => {
  for (const source of [/ab/dgiy, runInNewContext("/ab/gi"), /(?:)/u]) {
    source.lastIndex = 2;
    const copy = clone(source);
    assert.notEqual(copy, source);
    assert.equal(copy.source, source.source);
    assert.equal(copy.flags, source.flags);
    assert.equal(copy.lastIndex, 2);
    copy.lastIndex = 0;
    assert.equal(source.lastIndex, 2);
  }
});

test("shadowed constructors and subclass constructors are not consulted", () => {
  const list = runInNewContext(
    "[[1], /x/gy, new Date(123), new Uint16Array([1]), new ArrayBuffer(4)]",
  );
  list.push(Buffer.from([1]));
  for (const value of list)
    Object.defineProperty(value, "constructor", {
      get() {
        throw Error("unexpected read");
      },
    });
  const out = Array.from(list, clone);
  assert.deepEqual(out, [
    [1],
    /x/gy,
    new Date(123),
    new Uint16Array([1]),
    new ArrayBuffer(4),
    Buffer.from([1]),
  ]);
  class Patterns extends Array {
    static get [Symbol.species]() {
      throw Error("species");
    }
  }
  assert.deepEqual(clone(new Patterns("a", "b")), ["a", "b"]);
});

test("copy bytes for buffers and array buffers, and share numeric view ranges", () => {
  const buf = Buffer.from([1, 2, 3]).subarray(1);
  const bytes = clone(buf);
  bytes[0] = 99;
  assert.equal(buf[0], 2);
  const arr = new Uint8Array([2, 3]);
  const copied = clone(arr.buffer);
  assert.deepEqual(new Uint8Array(copied), arr);
  arr[0] = 0;
  assert.equal(new Uint8Array(copied)[0], 2);
  for (const View of [
    Int8Array,
    Int16Array,
    Int32Array,
    Uint8Array,
    Uint8ClampedArray,
    Uint16Array,
    Uint32Array,
    Float32Array,
    Float64Array,
  ]) {
    const src = new View([1, 2, 3, 4]).subarray(1, 3);
    const view = clone(src);
    assert.notEqual(view, src);
    assert.equal(view.buffer, src.buffer);
    assert.equal(view.byteOffset, src.byteOffset);
    assert.equal(view.length, 2);
    view[1] = 42;
    assert.equal(src[1], 42);
  }
});

test("map and set membership is independent, member identities remain shared", () => {
  const id = {},
    value = { flag: true };
  const map = new Map([[id, value]]),
    set = new Set([value]);
  const a = clone(map),
    b = clone(set);
  assert.equal(a.get(id), value);
  assert.ok(b.has(value));
  a.clear();
  b.clear();
  assert.equal(map.size, 1);
  assert.equal(set.size, 1);
  const failure = new Error("stop");
  assert.equal(Object.getPrototypeOf(clone(failure)), failure);
  assert.ok(Number.isNaN(clone(new Date(NaN)).getTime()));
});
