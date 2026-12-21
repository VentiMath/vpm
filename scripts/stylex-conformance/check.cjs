"use strict";
const assert = require("node:assert/strict");
const candidate = require(process.env.STYLEX_ENTRY || "../../packages/vstylex");
const latest = require("current-stylex");
const app = require("@stylexjs/stylex");
let count = 0;
require("../styleq-conformance/samples.cjs")((args, i) => {
  for (const name of ["props", "attrs"]) {
    const actual = candidate[name](...args);
    for (const control of [app, latest]) {
      assert.deepEqual(
        actual,
        control[name](...args),
        name + " case " + i + " " + JSON.stringify(args),
      );
      count++;
    }
  }
});
const variable = { "--tokenName": 1 };
assert.deepEqual(candidate.attrs(variable), latest.attrs(variable));
assert.notDeepEqual(app.attrs(variable), latest.attrs(variable));
console.log(
  count,
  "runtime comparisons passed. Mixed-case CSS variable names follow 0.19.2.",
);
