"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/adapters/";
const upstream = "lz-string",
  vpm = "vlz-string";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  ["Short fragment", "<button>Next</button>"],
  ["Item list", "<li><a>Warm-up</a></li>".repeat(50)],
].map(([name, source]) => {
  const expected = control(upstream).compressToEncodedURIComponent(source);
  return {
    name,
    make(line) {
      const api = load(line);
      return () => api.compressToEncodedURIComponent(source);
    },
    validate(value) {
      assert.equal(value, expected);
    },
  };
});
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
