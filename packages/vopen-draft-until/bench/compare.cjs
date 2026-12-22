"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "@open-draft/until",
  vpm = "vopen-draft-until";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Resolve handler",
    make(line) {
      const f = load(line);
      const run = async () => 200;
      return () => f.until(run);
    },
    validate(x) {
      assert.deepEqual(x, { data: 200, error: null });
    },
    async: true,
  },
  {
    name: "Failed lookup",
    make(line) {
      const f = load(line);
      const run = () => Promise.reject("missing");
      return () => f.until(run);
    },
    validate(x) {
      assert.deepEqual(x, { error: "missing", data: null });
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
