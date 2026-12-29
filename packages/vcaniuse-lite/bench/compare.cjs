"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const controls = "../../scripts/browserslist-conformance/";
const searches = require(path.join(root, controls, "measure.cjs"));
const upstream = "caniuse-lite",
  vpm = "vcaniuse-lite";
const cases = searches(upstream, [
  ["Select global versions covering 90%", "cover 90%"],
  ["Filter versions by release date", "since 2025-01-01"],
]);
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
      "global.json",
      "formats.json",
      "agents.cjs",
      "decode.cjs",
      "feature.cjs",
      "region.cjs",
      ...[
        "measure.cjs",
        "graph.cjs",
        "usage-data.cjs",
        "current/package-lock.json",
      ].map((s) => controls + s),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
