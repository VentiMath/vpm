"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/env-paths-conformance/";
const upstream = "@ionic/utils-array",
  vpm = "vionic-utils-array";
const installed = require(
  path.resolve(root, fixture, "node_modules", upstream),
);
const tools = Array.from({ length: 24 }, (_, i) => "/tools/" + i + "/pod");
const hits = new Set([tools[3], tools[17]]);
const check = async (file) => hits.has(file);
const exts = [".com", ".exe", ".bat", ".cmd"];
function measure(name, work, expected) {
  return {
    name,
    async: true,
    make(side) {
      const api = side === upstream ? installed : require(root);
      return () => work(api);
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
      measure(
        "24 PATH candidates, two hits",
        (api) => api.concurrentFilter(tools, check),
        [...hits],
      ),
      measure(
        "24 PATH candidates, no hits",
        (api) => api.concurrentFilter(tools, async () => false),
        [],
      ),
      measure(
        "Four suffixes over 24 PATH entries",
        (api) =>
          api.map(exts, (ext) =>
            api.concurrentFilter(
              tools,
              async (file) => ext === ".exe" && hits.has(file),
            ),
          ),
        [[], [...hits], [], []],
      ),
    ],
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
