"use strict";
const assert = require("node:assert/strict");
const candidate = require(process.env.STYLEX_ENTRY || "../../packages/vstylex");
const { stack } = require("@astryxdesign/core/Layout");
const app = require("@stylexjs/stylex");
let count = 0;
function compare(args, context) {
  for (const name of ["props", "attrs"]) {
    assert.deepEqual(
      candidate[name](...args),
      app[name](...args),
      name + " case " + context,
    );
    count++;
  }
}
require("../styleq-conformance/samples.cjs")(compare);

// Use the installed layout helper so changes to compiled slots are exercised.
for (const direction of ["horizontal", "vertical"])
  for (const gap of [undefined, 0, 2, 4])
    for (const wrap of [undefined, "wrap"])
      for (const crossAlign of ["center", "start", "end", "stretch"]) {
        const opts = { direction, gap, wrap, crossAlign };
        const rules = stack(opts);
        const changes = stack({
          ...opts,
          gap: gap === 2 ? 4 : 2,
          crossAlign: "center",
        });
        compare(rules, JSON.stringify(opts));
        compare(
          [
            rules,
            [false, changes, { "--gapScale": gap ?? 0, "--pressAlpha": 1 }],
          ],
          JSON.stringify(opts),
        );
      }
const variables = { "--tokenName": 1, "--token-name": 0 };
assert.deepEqual(candidate.attrs(variables), app.attrs(variables));
assert.equal(candidate.attrs(variables).style, "--tokenName:1;--token-name:0");
console.log(count, "runtime comparisons passed against StyleX 0.19.2.");
