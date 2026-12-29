"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/sass-helpers-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "immutable",
  vpm = "vimmutable";
const { fixture } = source("./fixture.cjs");
let hooked;
function load(side) {
  if (side === upstream)
    return { api: source(upstream), sass: source("sass-embedded") };
  hooked ??= fixture(path.resolve(root, base), [upstream]);
  return { api: hooked.load(upstream), sass: hooked.load("sass-embedded") };
}
const cases = [
  {
    name: "Sass startup hash calls",
    make(side) {
      const { hash } = load(side).api;
      return () => hash(true) ^ hash(false) ^ hash(null) ^ hash([]);
    },
    validate(n) {
      assert.ok(Number.isInteger(n));
    },
  },
  {
    name: "Compound unit cancellation",
    make(side) {
      const { SassNumber } = load(side).sass;
      const unit = { numeratorUnits: ["in", "s"], denominatorUnits: ["px"] };
      return () => new SassNumber(3, unit);
    },
    validate(n) {
      assert.equal(n.value, 288);
      assert.equal(n.numeratorUnits.first(), "s");
    },
  },
  {
    name: "Sass list conversion",
    make(side) {
      const { SassList, SassNumber } = load(side).sass;
      const fields = [2, 4, 8, 16].map((n) => new SassNumber(n, "px"));
      return () => new SassList(fields).asList.map((x) => x.value).toArray();
    },
    validate(a) {
      assert.deepEqual(a, [2, 4, 8, 16]);
    },
  },
  {
    name: "Ordered Sass key lookup",
    make(side) {
      const { api, sass } = load(side);
      const pairs = Array.from({ length: 8 }, (_, i) => [
        new sass.SassString("key" + i),
        new sass.SassNumber(i),
      ]);
      const key = new sass.SassString("key6");
      return () => new sass.SassMap(api.OrderedMap(pairs)).get(key);
    },
    validate(n) {
      assert.equal(n.value, 6);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      base + "package-lock.json",
      base + "fixture.cjs",
    ],
    cleanup: () => hooked?.close(),
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
