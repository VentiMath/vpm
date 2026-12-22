"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture =
  "../../scripts/testing-library-conformance/../debug-conformance/";
const upstream = "has-flag",
  vpm = "vhas-flag";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Color flag",
    make(line) {
      const f = load(line);
      const args = ["node", "sass", "--quiet", "--color=256"];
      return () => f("color=256", args);
    },
    validate(x) {
      assert.deepEqual(x, true);
    },
  },
  {
    name: "Option terminator",
    make(line) {
      const f = load(line);
      const args = ["node", "sass", "--", "--color"];
      return () => f("color", args);
    },
    validate(x) {
      assert.deepEqual(x, false);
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
