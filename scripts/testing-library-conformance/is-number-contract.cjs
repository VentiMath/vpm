"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("is-number"),
  v = require(directory("vis-number"));
for (let i = -500; i <= 500; i++)
  for (const val of [
    i,
    String(i),
    " " + i + " ",
    "0" + i,
    i + "e2",
    i + "n",
    i + "px",
    i + ".5",
    "0x" + i,
  ])
    a.equal(v(val), ref(val));
for (const val of [
  Number.MAX_VALUE,
  Number.MIN_VALUE,
  NaN,
  Infinity,
  "∞",
  1n,
  false,
  Symbol(),
  new Number(3),
  {},
  null,
  [],
  undefined,
])
  a.equal(v(val), ref(val));
let count = 0;
require.cache[get.resolve("is-number")].exports = (x) => {
  count++;
  return v(x);
};
const range = get("to-regex-range");
for (const [x, y] of [
  ["001", "024"],
  [-20, 17],
  [5, 100],
]) {
  const re = new RegExp("^(?:" + range(x, y) + ")$");
  a.ok(re.test(x) && re.test(y));
}
a.ok(count > 0);
a.throws(() => range("x", 12), TypeError);
