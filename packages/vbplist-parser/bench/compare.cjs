"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const fixtures = require(path.resolve(root, dir, "binary/messages.cjs"))(true);
const upstream = "bplist-parser",
  vpm = "vbplist-parser";
const old = require(path.resolve(root, dir, "node_modules/bplist-parser"));
function measure(name, input) {
  const expected = old.parseBuffer(input);
  return {
    name,
    make(line) {
      const impl = line === upstream ? old : require(root);
      return () => impl.parseBuffer(input);
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("Install status", fixtures.progress),
      measure("Four connected devices", fixtures.devices),
      measure("Synthetic device record", fixtures.record),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "binary/messages.cjs",
      dir + "binary/fixtures.py",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
