"use strict";
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const assert = require("node:assert/strict");
const { options } = require("./clone.cjs");
const clone = candidate("vshallow-clone");
const control = require("shallow-clone");

const data = options();
const key = Symbol("key"),
  child = { preset: "env" };
const cases = [
  null,
  undefined,
  1,
  0,
  NaN,
  3n,
  "transform",
  true,
  data,
  ...Object.values(data),
  ...data.plugins,
  Object.freeze([child, , undefined]),
  Object.freeze({ [key]: child }),
  Object.create(null),
  Object(key),
  new Date(0),
  new Date(NaN),
  new Map([[key, child]]),
  new Set([child]),
  Buffer.from([3, 5]),
  new Uint8Array([4, 8]).buffer,
  new WeakSet(),
  new DataView(new ArrayBuffer(4)),
  new BigInt64Array([2n]),
];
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
  cases.push(new View([0, 1, 2, 3]).subarray(1, 3));
}
for (const flags of ["", "d", "g", "y", "ig", "gimu", "dgsuy", "v"])
  for (const source of ["", "parser", "\\.tsx?$", "/flow/", "(?:α|β)"])
    for (const lastIndex of [0, 1, 1024]) {
      const x = new RegExp(source, flags);
      x.lastIndex = lastIndex;
      cases.push(x);
    }
for (const x of cases) {
  const a = control(x),
    b = clone(x);
  if (x instanceof RegExp) {
    // Compare public pattern properties and execution. Bun distinguishes
    // equivalent empty expressions built from "" and from "(?:)".
    const run = (re) => [
      re.source,
      re.flags,
      re.lastIndex,
      re.exec("/flow/parser.tsx"),
      re.lastIndex,
    ];
    assert.deepEqual(run(b), run(a));
  } else assert.deepEqual(b, a);
  assert.equal(Object.is(b, x), Object.is(a, x));
  if (x instanceof RegExp) assert.equal(b.lastIndex, a.lastIndex);
  if (ArrayBuffer.isView(x))
    assert.equal(b.buffer === x.buffer, a.buffer === x.buffer);
}

const input = JSON.parse('{"__proto__":{"flag":true}}');
assert.equal(Object.getPrototypeOf(control(input)), input.__proto__);
assert.equal(Object.getPrototypeOf(clone(input)), Object.prototype);
assert.equal(clone(input).__proto__, input.__proto__);
assert.equal(typeof control(key), "object");
assert.equal(clone(key), key);
for (const x of [
  [1],
  /pattern/,
  new Date(),
  new Int16Array(1),
  Buffer.alloc(1),
]) {
  Object.defineProperty(x, "constructor", {
    get() {
      throw Error("constructor read");
    },
  });
  assert.throws(() => control(x), /constructor read/);
  assert.notEqual(clone(x), x);
}
console.log(
  cases.length,
  "paired shallow copies plus prototype, symbol and five constructor checks passed",
);
const deep = rebind(require.resolve("clone-deep"), { "shallow-clone": clone });
require("./worker.cjs")(deep).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
