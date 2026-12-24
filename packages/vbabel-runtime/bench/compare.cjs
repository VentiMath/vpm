"use strict";
require("../../../scripts/check-bun.cjs");
const a = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/babel-runtime-conformance/";
const ref = require("node:module").createRequire(
  path.join(root, fixture, "package.json"),
);
const upstream = "@babel/runtime",
  vpm = "vbabel-runtime";
const original = {
    extends: ref("@babel/runtime/helpers/extends"),
    objectWithoutPropertiesLoose: ref(
      "@babel/runtime/helpers/objectWithoutPropertiesLoose",
    ),
  },
  ours = require("../index.cjs");
const base = { label: "Deadline", readOnly: false, disabled: false };
const picker = {
  ...base,
  format: "MM/dd/yyyy",
  value: new Date(2026, 10, 12),
  slots: {},
  slotProps: {},
  timezone: "default",
  onChange() {},
  minDate: null,
  maxDate: null,
  showDaysOutsideCurrentMonth: true,
  open: false,
};
const presentation = { label: "Event", disabled: true };
const omit = ["value", "format", "onChange", "minDate", "maxDate", "open"];
const cases = [
  ["Merge field props", (p) => () => p.extends({}, base, presentation)],
  [
    "Merge picker defaults",
    (p) => () => p.extends({}, base, picker, presentation),
  ],
  [
    "Forward remaining props",
    (p) => () => p.objectWithoutPropertiesLoose(picker, omit),
  ],
  [
    "Filter and merge",
    (p) => () =>
      p.extends({}, p.objectWithoutPropertiesLoose(picker, omit), presentation),
  ],
].map(([name, build]) => {
  const expected = build(original)();
  return {
    name,
    make(line) {
      return build(line === upstream ? original : ours);
    },
    validate(value) {
      a.deepEqual(value, expected);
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
      "index.cjs",
      "helpers/extends.cjs",
      "helpers/objectWithoutPropertiesLoose.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
