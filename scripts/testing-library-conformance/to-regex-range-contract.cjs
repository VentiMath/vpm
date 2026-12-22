"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("to-regex-range"),
  v = require(directory("vto-regex-range"));
function check(x, y, opts) {
  const left = new RegExp("^(?:" + ref(x, y, opts) + ")$"),
    right = new RegExp("^(?:" + v(x, y, opts) + ")$");
  for (let i = -150; i <= 150; i++) {
    for (const s of [
      String(i),
      (i < 0 ? "-" : "") + String(Math.abs(i)).padStart(3, "0"),
    ])
      a.equal(right.test(s), left.test(s), [x, y, s].join(" "));
  }
}
for (let i = -123; i <= 123; i += 7)
  for (let j = -119; j < 130; j += 14) check(i, j, { wrap: false });
for (const options of [
  {},
  { strictZeros: true },
  { capture: true },
  { relaxZeros: false },
  { shorthand: true },
])
  for (const pair of [
    ["001", "023"],
    ["099", "112"],
    ["-003", "012"],
    [102, 1],
    [-128, 120],
    [8, 9],
  ])
    check(...pair, options);
const path = get.resolve("to-regex-range");
let calls = 0;
require.cache[path].exports = (...args) => {
  calls++;
  return v(...args);
};
const fill = get("fill-range");
const pattern = fill("010", "020", { toRegex: true, strictZeros: true });
const re = new RegExp("^(?:" + pattern + ")$");
a.ok(re.test("015"));
a.ok(!re.test("021"));
a.ok(calls > 0);
