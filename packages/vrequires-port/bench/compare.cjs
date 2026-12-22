"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "requires-port",
  vpm = "vrequires-port";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "HTTPS defaults",
    make(line) {
      const f = load(line);
      const ports = ["443", "80", "8443", ""];
      let i = 0;
      return () => (f(ports[i++ & 3], "https:") ? 1 : 0);
    },
    validate(x) {
      assert.ok(x === 0 || x === 1);
    },
  },
  {
    name: "WebSocket override",
    make(line) {
      const f = load(line);
      return () => f("8080", "ws:");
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
