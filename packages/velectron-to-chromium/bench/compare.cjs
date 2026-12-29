"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const controls = "../../scripts/browserslist-conformance/";
const root = path.resolve(__dirname, "..");
const searches = require(path.join(root, controls, "measure.cjs"));
const upstream = "electron-to-chromium",
  vpm = "velectron-to-chromium";
const cases = searches(upstream, [
  ["Select an Electron patch release", "electron 37.10.0"],
  ["Map the last three Electron major lines", "last 3 electron major versions"],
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
      "versions.cjs",
      ...[
        "measure.cjs",
        "graph.cjs",
        "electron-data.cjs",
        "current/package-lock.json",
      ].map((s) => controls + s),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
