"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const redent = require("vredent");
test("both entries strip by default and retain relative indentation", async () => {
  assert.equal(redent, (await import("vredent")).default);
  assert.equal(
    redent("  Header\n    Value\n  Score\n"),
    "Header\n  Value\nScore\n",
  );
  assert.equal(redent("  x\n   y", 0), "x\n y");
});
test("Jest DOM link and multiline diagnostic strings", () => {
  const href = 'href="/apps/contests/usamo/winners/1997"';
  assert.equal(redent(href, 2), "  " + href);
  assert.equal(
    redent("    Score\n      Team\n\n    Grade", 2),
    "  Score\n    Team\n\n  Grade",
  );
  assert.equal(redent(" \n\t\n", 2), " \n\t\n");
});
test("includeEmptyLines preserves the CRLF sequence and trailing blank", () => {
  const opts = Object.freeze({ indent: ">", includeEmptyLines: true });
  assert.equal(redent("  x\r\n\r\n   y\r\n", 1, opts), ">x\r\n>\r\n> y\r\n>");
  assert.equal(redent("", 2, opts), ">>");
  assert.equal(redent("  \n  ", 1, opts), ">  \n>  ");
});
test("prefix characters are literal", () => {
  for (const prefix of ["$&", "$`", "$'", "$$", "📝", "$1", "\\frac"]) {
    const p = prefix.repeat(2);
    assert.equal(
      redent("  x\n   y", 2, { indent: prefix }),
      p + "x\n" + p + " y",
    );
  }
});
test("reject invalid inputs even if the count would skip insertion", () => {
  assert.throws(() => redent(false), TypeError);
  assert.throws(() => redent("ok", 0, { indent: 1 }), TypeError);
  assert.throws(() => redent("ok", "1"), TypeError);
  for (const count of [-1, Infinity, NaN, 1.5])
    assert.throws(() => redent("  x", count), RangeError);
});
test("mixed line endings, short blank lines, repeated indentation", () => {
  const source = "  a\r\n  b\r \u2028  c\u2029    d\n";
  const expected = "\ta\r\n\tb\r \u2028\tc\u2029\t  d\n";
  assert.equal(redent(source, 1, { indent: "\t" }), expected);
  assert.equal(
    redent(expected, 1, { indent: "\t" }),
    expected.replace(" \u2028", "\u2028"),
  );
});
