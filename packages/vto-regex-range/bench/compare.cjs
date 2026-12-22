"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "to-regex-range",
  vpm = "vto-regex-range";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Reused glob range",
    make(line) {
      const f = load(line);
      return () => f(10, 1000);
    },
    validate(x) {
      assert.match("153", new RegExp("^(?:" + x + ")$"));
    },
  },
  {
    name: "Compile uncached",
    make(line) {
      const f = load(line);
      return () => (f.clearCache(), f(-12, 260));
    },
    validate(x) {
      assert.match("-10", new RegExp("^(?:" + x + ")$"));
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
      "../vis-number/index.cjs",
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
