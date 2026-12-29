"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/babel-types-conformance/";
const { targets, queries } = require(resolve(root, controls, "compat.cjs"));
const upstream = "@babel/compat-data",
  vpm = "vbabel-compat-data";
const names = Object.keys(require(root).plugins);
function selection(h, browsers) {
  const matrix = h.default({ browsers }, { ignoreBrowserslistConfig: true });
  return () => names.filter((n) => h.isRequired(n, matrix));
}
const cases = queries.map((query, i) => ({
  name:
    "Choose transforms for " + (i ? "development" : "production") + " browsers",
  make(side) {
    return selection(targets(side === vpm), query);
  },
  validate(value) {
    assert.deepEqual(value, selection(targets(false), query)());
  },
}));
cases.push({
  name: "Intersect native module support with browser targets",
  make(side) {
    const h = targets(side === vpm);
    return () =>
      h.default(
        { browsers: queries[0], esmodules: "intersect" },
        { ignoreBrowserslistConfig: true },
      );
  },
  validate(value) {
    assert.deepEqual(
      value,
      targets(false).default(
        { browsers: queries[0], esmodules: "intersect" },
        { ignoreBrowserslistConfig: true },
      ),
    );
  },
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
      "plugins.cjs",
      "native-modules.cjs",
      controls + "compat.cjs",
      controls + "targets-control/package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
