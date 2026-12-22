"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "universalify",
  vpm = "vuniversalify";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Promisified read callback",
    make(line) {
      const f = load(line);
      const read = f.fromCallback((v, done) => done(null, v + 1));
      return () => read(3);
    },
    validate(x) {
      assert.deepEqual(x, 4);
    },
    async: true,
  },
  {
    name: "Promise passthrough",
    make(line) {
      const f = load(line);
      const read = f.fromPromise(async (n) => n + 1);
      return () => read(3);
    },
    validate(x) {
      assert.deepEqual(x, 4);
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
