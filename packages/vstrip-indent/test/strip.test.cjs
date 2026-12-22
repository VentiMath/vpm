"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const strip = require("vstrip-indent");
const { dedent } = strip;

test("CommonJS and ESM share default and named exports", async () => {
  const esm = await import("vstrip-indent");
  assert.equal(esm.default, strip);
  assert.equal(esm.dedent, dedent);
});
test("relative indentation, short blank lines and trailing whitespace survive", () => {
  assert.equal(
    strip("   Score \n \n  Grade\n\t   Result  \n"),
    " Score \n \nGrade\n  Result  \n",
  );
  assert.equal(strip("  \na\n   z"), "  \na\n   z");
  assert.equal(strip("\t \r\n  \t"), "\t \r\n  \t");
  assert.equal(strip("    \tA\r\n\t\tB\r  \tc\n"), "  \tA\r\nB\r\tc\n");
});
test("dedent only removes outer blank lines", () => {
  for (const line of ["\n", "\r", "\r\n", "\u2028", "\u2029"]) {
    const value = ["   ", "  a ", "  ", "    b\t", " "].join(line);
    assert.equal(dedent(value), "a " + line + line + "  b\t");
    assert.equal(dedent("   " + line + "\t"), "");
  }
  assert.equal(dedent("\n    a\n  b   \n  \n"), "  a\nb   ");
  assert.equal(dedent("  "), "");
  assert.equal(dedent("\n  \u00a0\n  x\n\u00a0"), "x");
});
test("line breaks and non-ASCII margin policy agree with min-indent", () => {
  assert.equal(strip("  \u00a0a\n    y"), "  \u00a0a\ny");
  assert.equal(strip("  A\r  B\u2029\t\tC\n  🎨"), "A\rB\u2029C\n🎨");
});
test("wide and varied margins retain short blank lines", () => {
  const prefix = " ".repeat(100000);
  assert.equal(strip(prefix + "ABC\n" + prefix + "  DEF"), "ABC\n  DEF");
  assert.equal(strip(prefix + "a\n \n" + prefix + "b"), "a\n \nb");
  for (let i = 1; i <= 96; i++)
    assert.equal(strip("\t".repeat(i) + "$&"), "$&");
});
test("reject nonstrings", () => {
  for (const value of [15, null, undefined, {}])
    for (const fn of [strip, dedent]) assert.throws(() => fn(value), TypeError);
});
