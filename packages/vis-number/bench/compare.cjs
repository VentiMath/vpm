"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "is-number",
  vpm = "vis-number";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Mixed endpoints",
    make(line) {
      const f = load(line);
      const items = [123, "045", "-73", "  ", "abc", Infinity, false];
      let i = 0;
      return () => f(items[i++ % items.length]);
    },
    validate(x) {
      assert.equal(typeof x, "boolean");
    },
  },
  {
    name: "Padded decimals",
    make(line) {
      const f = load(line);
      const s = ["0003", "500", "07", "0031"];
      let i = 0;
      return () => f(s[i++ & 3]);
    },
    validate(x) {
      assert.deepEqual(x, true);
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
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
