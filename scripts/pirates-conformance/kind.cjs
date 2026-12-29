"use strict";
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const { bind, options } = require("./clone.cjs");
const reference = require("kind-of");
const kind = candidate("vkind-of");
const control = bind(),
  vpm = bind(kind);

const values = [
  undefined,
  null,
  true,
  false,
  Infinity,
  -0,
  NaN,
  4n,
  "",
  "test",
  Symbol(),
  ...[1, "a", false, 2n, Symbol()].map(Object),
  Object.create(null),
  arguments,
  new (class Foo {})(),
  class Bar {},
  () => {},
  function* () {},
  async () => {},
  async function* () {},
  (function* () {})(),
  (async function* () {})(),
  Promise.resolve(1),
  new TypeError(),
  new WeakMap(),
  new WeakSet(),
  new SharedArrayBuffer(3),
  [].entries(),
  "".matchAll(/a/g).next,
  "x"[Symbol.iterator](),
  new Set().values(),
  new Map().keys(),
  ...runInNewContext(
    "[{}, [], /re/i, new Date(0), new Map(), new Set(), new Uint8Array(2)]",
  ),
  ...Object.values(options()).flat(2),
];
const pattern = /transform/gi;
pattern.lastIndex = 2;
const copyable = [
  { label: 1 },
  [1, 2],
  new Date(42),
  pattern,
  new Map([["option", 2]]),
  new Set(["flag"]),
  Buffer.from([1, 3]),
  new ArrayBuffer(4),
  new DataView(new ArrayBuffer(2)),
  ...[
    Uint8Array,
    Uint8ClampedArray,
    Uint16Array,
    Uint32Array,
    Int8Array,
    Int16Array,
    Int32Array,
    Float32Array,
    Float64Array,
  ].map((C) => new C([1, 2, 3]).subarray(1)),
];
for (const x of [...values, ...copyable]) assert.equal(kind(x), reference(x));
for (const x of copyable) {
  for (const mode of ["shallow", "deep"]) {
    const a = control[mode](x),
      b = vpm[mode](x);
    assert.deepEqual(b, a);
    assert.equal(a === x, b === x);
    if (x === pattern) assert.equal(b.lastIndex, 2);
    if (ArrayBuffer.isView(x))
      assert.equal(a.buffer === x.buffer, b.buffer === x.buffer);
  }
}

for (const opts of [
  { callee() {}, length: 1, nested: {} },
  { next() {}, throw() {}, return() {}, nested: {} },
]) {
  assert.equal(control.deep(opts), opts);
  const copy = vpm.deep(opts);
  assert.deepEqual(copy, opts);
  assert.notEqual(copy.nested, opts.nested);
}
assert.throws(
  () =>
    reference({
      get constructor() {
        throw Error("read");
      },
    }),
  /read/,
);
assert.equal(
  kind({
    get constructor() {
      throw Error("read");
    },
  }),
  "object",
);
console.log(
  values.length + copyable.length,
  "classifier comparisons,",
  2 * copyable.length,
  "clone calls and two option aliasing regressions passed",
);
require("./worker.cjs")(vpm.deep).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
