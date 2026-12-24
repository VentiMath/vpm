"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict"),
  root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/prop-types-conformance/";
const upstream = "prop-types",
  vpm = "vprop-types";
const control = require(path.join(root, fixture, "node_modules/prop-types")),
  ours = require("../index.cjs");
function schema(p) {
  return {
    series: p.array.isRequired,
    type: p.oneOf(["area", "bar", "line", "donut", "polarArea"]),
    options: p.object,
    height: p.oneOfType([p.number, p.string]),
    width: p.oneOfType([p.number, p.string]),
  };
}
const chart = {
  type: "line",
  height: 320,
  width: "100%",
  options: {},
  series: [{ data: [2, 3] }],
};
const field = {
  open: true,
  label: "Date",
  slots: { field: "input" },
  value: new Date(),
  onChange() {},
};
const rows = {
  values: Array.from({ length: 12 }, (_, i) => ({ label: "Band " + i, x: i })),
};
const cases = [
  ["Chart declarations", (p) => () => schema(p)],
  ["Chart props", schema, chart],
  [
    "Picker fields",
    (p) => ({
      label: p.node,
      open: p.bool,
      slots: p.shape({ field: p.elementType }),
      value: p.instanceOf(Date),
      onChange: p.func.isRequired,
    }),
    field,
  ],
  [
    "Nested values",
    (p) => ({
      values: p.arrayOf(
        p.shape({ label: p.string.isRequired, x: p.number.isRequired }),
      ),
    }),
    rows,
  ],
].map(([name, build, values]) => ({
  name,
  make(line) {
    const p = line === upstream ? control : ours;
    if (!values) return build(p);
    const rules = build(p);
    return () => p.checkPropTypes(rules, values, "prop", "Field");
  },
  validate(value) {
    if (values) a.equal(value, undefined);
    else a.equal(typeof value.series, "function");
  },
}));
console.error = (message) => {
  throw Error(message);
};
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "validate.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    process.stderr.write(e.stack + "\n");
    process.exitCode = 1;
  });
