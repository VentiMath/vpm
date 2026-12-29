"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const controls = "../../scripts/browserslist-conformance/";
const { application, source } = require(path.join(root, controls, "graph.cjs"));
const upstream = "browserslist",
  vpm = "vbrowserslist";
const cases = [
  ["Production usage and exclusions", application[0]],
  ["Development recent versions", application[1]],
  ["Global coverage to 90%", "cover 90%"],
  ["Baseline 2024 mobile targets", "baseline 2024", { mobileToDesktop: true }],
].map(([name, query, options]) => {
  const expected = source(upstream)(query, options);
  return {
    name,
    make(side) {
      const resolve = side === upstream ? source(upstream) : require(root);
      return () => resolve(query, options);
    },
    validate(actual) {
      assert.deepEqual(actual, expected);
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
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "config.cjs",
      controls + "graph.cjs",
      controls + "current/package-lock.json",
      "../vcaniuse-lite/global.json",
      "../vnode-releases/index.cjs",
      "../velectron-to-chromium/versions.cjs",
      "../vbaseline-browser-mapping/timeline.json",
      "../vbaseline-browser-mapping/index.cjs",
      "../vcaniuse-lite/agents.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
