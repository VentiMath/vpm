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

// Compare both the data and which references the unchanged caller keeps.
class Plugin {
  constructor(id) {
    this.id = id;
  }
}
const plugin = new Plugin("alpha");
const callback = () => plugin;
const foreign = runInNewContext("({ flag: true })");
for (let mask = 0; mask < 256; mask++) {
  const base = mask & 1 ? Object.create({ inherited: "yes" }) : {};
  const inner = Object.assign(base, {
    targets: mask & 2 ? foreign : { node: true },
    plugin: mask & 4 ? plugin : { id: plugin.id },
    transform: mask & 8 ? callback : [callback],
    exclude: mask & 16 ? [/lib/gi] : [],
    parser: mask & 32 ? Object.create(null) : { plugins: ["typescript"] },
    cache: !!(mask & 64),
  });
  if (mask & 128) Object.freeze(inner);
  const input = { presets: [[callback, inner]] };
  const expected = control.deep(input),
    copy = subject.deep(input);
  assert.deepEqual(copy, expected);
  const config = copy.presets[0][1];
  assert.notEqual(config, inner);
  assert.notEqual(config.targets, inner.targets);
  assert.equal(
    Object.getPrototypeOf(config.targets),
    Object.getPrototypeOf(inner.targets),
  );
  assert.equal(copy.presets[0][0], callback);
  for (const field of Object.keys(inner)) {
    assert.equal(
      config[field] === inner[field],
      expected.presets[0][1][field] === inner[field],
    );
  }
  if (mask & 4) assert.equal(config.plugin, plugin);
  if (mask & 16) assert.notEqual(config.exclude[0], inner.exclude[0]);
}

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
