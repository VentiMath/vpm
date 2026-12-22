const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vto-regex-range");
test("cross zero and partition a large interval", () => {
  const re = new RegExp("^" + v(-100, 120) + "$");
  for (let i = -150; i < 150; i++)
    a.equal(re.test(String(i)), i >= -100 && i <= 120);
  a.equal(re.test("-0"), false);
  a.ok(v(1, Number.MAX_SAFE_INTEGER).length < 1600);
});
test("invalid input and options", () => {
  for (const value of [
    NaN,
    1.4,
    "3.2",
    "",
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    a.throws(() => v(value, 6), TypeError);
  a.equal(v(2, 1, { wrap: false }), "2|1");
  a.equal(v(9), "9");
  const re = new RegExp(
    "^" + v("003", "024", { strictZeros: true, capture: true }) + "$",
  );
  a.equal(re.exec("016")[1], "016");
  a.equal(re.test("16"), false);
  v.clearCache();
});
