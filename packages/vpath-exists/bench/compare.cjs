"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "path-exists",
  vpm = "vpath-exists";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Configuration file",
    make(line) {
      const f = load(line);
      return () => f.sync(__filename);
    },
    validate(x) {
      assert.deepEqual(x, true);
    },
  },
  {
    name: "Missing metadata",
    make(line) {
      const f = load(line);
      return () => f.sync(__filename + ".missing");
    },
    validate(x) {
      assert.deepEqual(x, false);
    },
  },
  {
    name: "Async access",
    make(line) {
      const f = load(line);
      return () => f(__filename);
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
