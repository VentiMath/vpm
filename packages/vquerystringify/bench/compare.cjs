"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "querystringify",
  vpm = "vquerystringify";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Parse parameters",
    make(line) {
      const f = load(line);
      return () => f.parse("?q=number+theory&day=2&x=%2B");
    },
    validate(x) {
      assert.deepEqual(x, { q: "number theory", day: "2", x: "+" });
    },
  },
  {
    name: "Format parameters",
    make(line) {
      const f = load(line);
      return () => f.stringify({ q: "number theory", day: 2 }, true);
    },
    validate(x) {
      assert.deepEqual(x, "?q=number%20theory&day=2");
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
