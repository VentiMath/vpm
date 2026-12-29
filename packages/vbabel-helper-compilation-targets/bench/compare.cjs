"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const controls = "../../scripts/browserslist-conformance/";
const { application } = require(path.join(root, controls, "graph.cjs"));
const { control, plugins: data } = require(
  path.join(root, controls, "targets-data.cjs"),
);
const upstream = "@babel/helper-compilation-targets",
  vpm = "vbabel-helper-compilation-targets";
const baseline = control(upstream);
assert.equal(Object.keys(data).length, 49);
const [production, development] = application.map((browsers) => ({ browsers }));
const options = { ignoreBrowserslistConfig: true };
const targets = baseline.default(production, options);
const include = new Set(),
  exclude = new Set();
const cases = [
  ["Repeat production query", (api) => api.default(production, options)],
  ["Repeat development query", (api) => api.default(development, options)],
  [
    "Select transforms for production",
    (api) => api.filterItems(data, include, exclude, targets, null),
  ],
  [
    "Explain resource management",
    (api) =>
      api.getInclusionReasons(
        "transform-explicit-resource-management",
        targets,
        data,
      ),
  ],
].map(([name, invoke]) => {
  const expected = invoke(baseline);
  return {
    name,
    make(side) {
      const api = side === upstream ? baseline : require(root);
      return () => invoke(api);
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
      "support.json",
      controls + "graph.cjs",
      controls + "targets/package-lock.json",
      controls + "targets-data.cjs",
      "../vbrowserslist/index.cjs",
      "../vbrowserslist/config.cjs",
      "../vsemver/index.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
