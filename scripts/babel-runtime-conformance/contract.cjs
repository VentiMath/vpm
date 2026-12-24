"use strict";
const a = require("node:assert/strict"),
  path = require("node:path");
const from = require("node:module").createRequire(
  path.resolve(
    process.env.VPM_LEAF_INSTALL ||
      path.join(__dirname, "../../packages/vbabel-runtime"),
    "package.json",
  ),
);
const merge = from("vbabel-runtime/helpers/extends"),
  without = from("vbabel-runtime/helpers/objectWithoutPropertiesLoose");
let runs = 0;
for (const version of ["@babel/runtime", "babel-current"]) {
  const assign = require(version + "/helpers/extends"),
    omit = require(version + "/helpers/objectWithoutPropertiesLoose");
  const names = [
    "open",
    "onClose",
    "value",
    "label",
    "disablePast",
    "sx",
    "slots",
    "onChange",
    "slotProps",
    "children",
    "aria-label",
    "id",
  ];
  const id = Symbol("private");
  for (let i = 0; i < 4096; i++) {
    const exclude = names.filter((n, index) => i & (1 << index));
    const data = Object.fromEntries(names.map((n, j) => [n, i * j]));
    const source = Object.assign(Object.create({ inherited: true }), data, {
      [id]: i,
    });
    const overrides = {
      id: "selected",
      open: true,
      slotProps: { field: { readOnly: true } },
    };
    const expected = omit(source, exclude),
      actual = without(source, exclude);
    a.deepEqual(actual, expected);
    a.deepEqual(
      merge({}, null, actual, overrides, source),
      assign({}, null, expected, overrides, source),
    );
    runs++;
  }
}
console.log(runs, "picker prop combinations matched Babel 7.28.6 and 8.1.8");
