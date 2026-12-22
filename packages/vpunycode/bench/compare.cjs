"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/adapters/";
const upstream = "punycode",
  vpm = "vpunycode";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control("punycode/") : require("../index.cjs");
const cases = [
  {
    name: "Unicode label",
    make(line) {
      const f = load(line);
      return () => f.encode("bücher");
    },
    validate(x) {
      assert.deepEqual(x, "bcher-kva");
    },
  },
  {
    name: "Read label",
    make(line) {
      const f = load(line);
      return () => f.decode("fsqu00a");
    },
    validate(x) {
      assert.deepEqual(x, "例子");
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
