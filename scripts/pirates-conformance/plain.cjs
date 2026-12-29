"use strict";
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const { bind, options } = require("./clone.cjs");
const reference = require("is-plain-object"),
  plain = candidate("vis-plain-object");
const control = bind(),
  subject = bind(candidate("vkind-of"), plain);
const samples = [
  undefined,
  null,
  0,
  true,
  NaN,
  2n,
  Symbol(),
  Object(3),
  "worker",
  [],
  new Map(),
  new Set(),
  /config/,
  new Uint8Array(4),
  new Date(0),
  new TypeError(),
  arguments,
  Object.create(null),
  new (class Custom {})(),
  function preset() {},
  async function plugin() {},
  Promise.resolve(),
  Object.create({}),
  Object.create(Object.prototype),
  Object.prototype,
  { constructor: Object },
  { constructor: null },
  { constructor: 2 },
  { toString: null },
  { hasOwnProperty: false },
  Object.freeze({ cache: false }),
  Object.create({ plugins: [[]] }),
  options(),
  ...runInNewContext(
    "[[], {}, new Date(),Object.create({}),Object.create(null), new (class Preset {})(),/a/]",
  ),
];
for (const x of samples) assert.equal(plain(x), reference(x));

require("./copy-options.cjs")(control.deep, subject.deep);

let calls = 0;
class Misleading {
  constructor() {
    calls++;
  }
  isPrototypeOf() {
    return true;
  }
}
const instance = new Misleading();
assert.notEqual(control.deep(instance), instance);
assert.equal(calls, 2);
assert.equal(subject.deep(instance), instance);
assert.equal(calls, 2);

const getter = Object.defineProperty({}, "constructor", {
  get() {
    throw Error("unexpected read");
  },
});
assert.throws(() => reference(getter), /unexpected read/);
assert.equal(plain(getter), false);
assert.equal(subject.deep(getter), getter);
console.log(
  samples.length,
  "plain record comparisons, 256 paired option copies and two constructor regressions passed",
);
require("./worker.cjs")(subject.deep).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
