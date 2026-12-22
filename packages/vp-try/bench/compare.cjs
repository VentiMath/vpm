"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "p-try",
  vpm = "vp-try";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Start file predicate",
    make(line) {
      const f = load(line);
      const match = (x) => x === 1;
      return () => f(match, 1);
    },
    validate(x) {
      assert.deepEqual(x, true);
    },
    async: true,
  },
  {
    name: "Adopt promise",
    make(line) {
      const f = load(line);
      const match = async (x) => x === 1;
      return () => f(match, 1);
    },
    validate(x) {
      assert.deepEqual(x, true);
    },
    async: true,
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
