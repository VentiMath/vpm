"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "isobject",
  vpm = "visobject";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Configuration values",
    make(line) {
      const f = load(line);
      const values = [{ name: "plugin" }, null, {}, false, ["ts"], new Map()];
      let i = 0;
      return () => f(values[i++ % values.length]);
    },
    validate(x) {
      assert.equal(typeof x, "boolean");
    },
  },
  {
    name: "Nested objects",
    make(line) {
      const f = load(line);
      const values = [{}, Object.create(null)];
      let i = 0;
      return () => f(values[i++ & 1]);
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
