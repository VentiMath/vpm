"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const controls = "../../scripts/browserslist-conformance/";
const searches = require(path.join(root, controls, "measure.cjs"));
const { source } = require(path.join(root, controls, "graph.cjs"));
const upstream = "baseline-browser-mapping",
  vpm = "vbaseline-browser-mapping";
function choose(name, input) {
  const options = { suppressWarnings: true, ...input };
  const expected = source(upstream).getCompatibleVersions(options);
  return {
    name,
    make(side) {
      const select = (side === upstream ? source(upstream) : require(root))
        .getCompatibleVersions;
      return () => select(options);
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
}
const cases = [
  choose("Select 2024 core browser minimums", { targetYear: 2024 }),
  choose("Select dated minimums with downstream browsers", {
    widelyAvailableOnDate: "2026-06-01",
    includeDownstreamBrowsers: true,
    includeKaiOS: true,
  }),
  ...searches(upstream, [
    ["Resolve Baseline 2024 through Browserslist", "baseline 2024"],
  ]),
];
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
      "timeline.json",
      ...[
        "measure.cjs",
        "graph.cjs",
        "baseline-data.cjs",
        "current/package-lock.json",
      ].map((x) => controls + x),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
