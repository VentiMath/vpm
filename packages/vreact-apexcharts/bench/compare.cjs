"use strict";
require("../../../scripts/check-bun.cjs");
process.env.NODE_ENV = "production";
const path = require("node:path"),
  a = require("node:assert/strict"),
  root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/react-apexcharts-conformance/";
const upstream = "react-apexcharts",
  vpm = "vreact-apexcharts";
const { workload, cleanup } = require(path.join(root, fixture, "measure.cjs"));
const cases = [
  ["Parent rerender", "same"],
  ["Cloned series", "clone"],
  ["Learner change", "data"],
  ["Theme update", "theme"],
  ["Family learner with sparse targets", "family"],
].map(([name, kind]) => ({
  name,
  async: true,
  make: (line) => workload(line === vpm, kind),
  validate: (ok) => a.equal(ok, true),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    cleanup,
    files: [
      "index.cjs",
      "config.cjs",
      "lifecycle.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vreact-fast-compare/index.cjs",
      fixture + "measure.cjs",
      fixture + "recording-engine.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
