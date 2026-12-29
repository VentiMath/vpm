"use strict";
require("../../../scripts/check-bun.cjs");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const controls = "../../scripts/browserslist-conformance/";
const root = path.resolve(__dirname, "..");
const searches = require(path.join(root, controls, "measure.cjs"));
const { history, schedule } = require(
  path.join(root, controls, "node-data.cjs"),
);
const upstream = "node-releases",
  vpm = "vnode-releases";
const baseline = path.join(root, controls, "current/node_modules", upstream);
const expected = require(path.join(baseline, history))
  .filter((r) => !r.version.includes("-"))
  .map((r) => r.version);
const cases = [
  {
    name: "Decode both JSON tables and collect Node versions",
    make(library) {
      const base = library === upstream ? baseline : root;
      const records = fs.readFileSync(path.join(base, history), "utf8");
      const windows = fs.readFileSync(path.join(base, schedule), "utf8");
      return () => [
        JSON.parse(records)
          .filter((r) => !r.version.includes("-"))
          .map((r) => r.version),
        JSON.parse(windows),
      ];
    },
    validate([versions, dates]) {
      assert.deepEqual(versions, expected);
      assert.equal(dates.v24.end, "2028-04-30");
    },
  },
  ...searches(upstream, [
    ["Select the last three major Node lines", "last 3 node major versions"],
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
      history,
      schedule,
      ...[
        "measure.cjs",
        "graph.cjs",
        "node-data.cjs",
        "current/package-lock.json",
      ].map((s) => controls + s),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
