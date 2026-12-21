"use strict";
const assert = require("node:assert/strict");
const original = require("styleq").styleq;
const candidate = require(
  process.env.STYLEQ_ENTRY || "../../packages/vstyleq",
).styleq;
let count = 0;
for (const config of [
  null,
  { disableCache: true },
  { disableMix: true },
  { transform: (r) => (r === true ? { color: "enabled" } : r) },
]) {
  const a = config ? original.factory(config) : original;
  const b = config ? candidate.factory(config) : candidate;
  require("./samples.cjs")((args, i) => {
    const expected = a(...args),
      actual = b(...args);
    assert.deepEqual(
      actual,
      expected,
      "case " + i + " " + JSON.stringify(args),
    );
    assert.deepEqual(
      Object.keys(actual[1] || {}),
      Object.keys(expected[1] || {}),
    );
    count++;
  });
}
console.log(count, "styleq 0.2.1 comparisons passed");
