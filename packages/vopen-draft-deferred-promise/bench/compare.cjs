"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/adapters/";
const upstream = "@open-draft/deferred-promise",
  vpm = "vopen-draft-deferred-promise";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Resolve intercepted response",
    make(line) {
      const f = load(line);
      function run() {
        const p = new f.DeferredPromise();
        p.resolve({ status: 200 });
        return p;
      }
      return () => run();
    },
    validate(x) {
      assert.deepEqual(x, { status: 200 });
    },
    async: true,
  },
  {
    name: "Abort",
    make(line) {
      const f = load(line);
      function run() {
        const p = new f.DeferredPromise();
        const result = p.catch((e) => e);
        p.reject("abort");
        return result;
      }
      return () => run();
    },
    validate(x) {
      assert.deepEqual(x, "abort");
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
