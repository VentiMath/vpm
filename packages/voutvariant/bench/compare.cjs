"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "outvariant",
  vpm = "voutvariant";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Handler check",
    make(line) {
      const f = load(line);
      return () => f.invariant(true, "handler %s", "GET");
    },
    validate(x) {
      assert.deepEqual(x, undefined);
    },
  },
  {
    name: "Request message",
    make(line) {
      const f = load(line);
      return () => f.format("[MSW] %s %s", "GET", "/demo");
    },
    validate(x) {
      assert.deepEqual(x, "[MSW] GET /demo");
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
