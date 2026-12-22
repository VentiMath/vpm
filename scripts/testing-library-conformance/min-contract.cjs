"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const { samples, checkMatchers } = require("./margins.cjs");
const measure = require(directory("vmin-indent") + "/index.cjs");
const reference = require("min-indent");
let count = 0;
for (const input of samples()) {
  assert.equal(measure(input), reference(input), JSON.stringify(input));
  count++;
}
checkMatchers("vmin-indent");
console.log(count, "margin measurements and six Jest DOM messages matched");
