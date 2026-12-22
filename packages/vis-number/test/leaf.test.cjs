const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vis-number");
test("padded inputs and exponent syntax", () => {
  for (const x of ["000", "-2", "+.5", "5.", "1e2", "0xff", 1, -0])
    a.equal(v(x), true);
  for (const x of [
    "",
    "  ",
    "1n",
    "03px",
    "1_000",
    NaN,
    Infinity,
    -Infinity,
    null,
    false,
    1n,
    [],
    Symbol(),
  ])
    a.equal(v(x), false);
});
test("never asks objects to convert", () => {
  a.equal(
    v({
      [Symbol.toPrimitive]() {
        throw Error("unexpected");
      },
    }),
    false,
  );
});
