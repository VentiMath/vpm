"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/styleq-conformance";
const base = {
  $$css: true,
  display: "flex",
  align: "stretch",
  gap: "g0",
  justify: "start",
};
const row = { $$css: true, direction: "row" };
const gap = { $$css: true, gap: "g2" };
const end = { $$css: true, justify: "end" };
const value = { $$css: "dynamic", color: "theme", padding: "p" };
const cases = [
  [
    "repeated layout",
    [base, row, gap, false, end, false],
    ["flex stretch row g2 end", null, ""],
  ],
  [
    "conditional button",
    [value, [false, { color: null }, gap], { color: "navy", "--space": 0 }],
    ["p g2", { color: "navy", "--space": 0 }, "dynamic"],
  ],
  ["fresh dynamic pair", null, ["theme p", { "--size": 24 }, "dynamic"]],
].map(([name, args, expected]) => ({
  name,
  make(file) {
    const { styleq } = require(file);
    return args
      ? () => styleq(...args)
      : () => styleq([value, { "--size": 24 }]);
  },
  validate: (result) => assert.deepEqual(result, expected),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(
      path.resolve(root, fixture, "node_modules/styleq"),
    ),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "/package-lock.json",
      fixture + "/node_modules/styleq",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
