"use strict";
const a = require("node:assert/strict"),
  path = require("node:path"),
  reference = require("prop-types"),
  react = require("react");
const candidate = process.env.VPM_LEAF_INSTALL
  ? require("node:module").createRequire(
      path.resolve(process.env.VPM_LEAF_INSTALL, "package.json"),
    )("vprop-types")
  : require("../../packages/vprop-types");
function result(p, rule, x) {
  const saved = console.error,
    errors = [];
  p.resetWarningCache();
  try {
    console.error = (m) => errors.push(m);
    p.checkPropTypes({ value: rule }, { value: x }, "prop", "Field");
  } finally {
    console.error = saved;
  }
  return errors;
}
const rules = (p) => [
  p.any,
  p.array,
  p.bigint,
  p.bool,
  p.func,
  p.number,
  p.object,
  p.string,
  p.symbol,
  p.element,
  p.node,
  p.elementType,
  p.oneOf(["line", "area", "bar", "polarArea"]),
  p.oneOfType([p.number, p.string]),
  p.instanceOf(Date),
  p.shape({ label: p.string.isRequired, open: p.bool }),
  p.arrayOf(p.number),
  p.objectOf(p.string),
  p.exact({ label: p.string }),
];
const modern = react.createElement("span", null, "Event");
const actual = rules(candidate),
  baseline = rules(reference);
const values = [
  undefined,
  null,
  "line",
  "",
  0,
  3.2,
  NaN,
  Infinity,
  true,
  false,
  1n,
  Symbol("a"),
  function Click() {},
  new Date(),
  /day/,
  {},
  { label: "Field" },
  { label: 3 },
  { label: "Choice", open: true },
  [],
  [1, 2],
  [1, "two"],
  react.Fragment,
  react.memo(() => null),
  react.forwardRef(() => null),
];
let count = 0;
for (const [i, r] of actual.entries())
  for (const required of [false, true])
    for (const value of values) {
      const ar = required ? r.isRequired : r,
        br = required ? baseline[i].isRequired : baseline[i];
      if (r === candidate.node && typeof value === "bigint") continue;
      const got = result(candidate, ar, value),
        expected = result(reference, br, value);
      a.equal(
        got.length,
        expected.length,
        "rule " + i + " value " + typeof value,
      );
      count++;
    }
for (const input of [null, 3, new Date(), "bad", ["a"]])
  a.deepEqual(
    result(candidate, candidate.number.isRequired, input),
    result(reference, reference.number.isRequired, input),
  );
for (const rule of ["element", "node"]) {
  a.equal(result(reference, reference[rule], modern).length, 1);
  a.deepEqual(result(candidate, candidate[rule], modern), []);
}
a.deepEqual(result(candidate, candidate.node, 7n), []);
console.log(
  count,
  "validation decisions, required-field diagnostics and React 19 cases passed",
);
