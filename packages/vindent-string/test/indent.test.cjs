"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const indent = require("vindent-string");
test("ESM and CommonJS share the callable entry", async () => {
  assert.equal((await import("vindent-string")).default, indent);
  assert.equal(indent("a\nb"), " a\n b");
});
test("blank lines, trailing separators and leading whitespace are retained", () => {
  const src = "\r\n   \n\t\n a\r\tz\u2028b\u2029 \n";
  assert.equal(indent(src, 2), "\r\n   \n\t\n   a\r  \tz\u2028  b\u2029 \n");
  assert.equal(indent(src, 0), src);
  assert.equal(indent(src, 3, { indent: "" }), src);
  assert.equal(indent(""), "");
});
test("one prefix per logical line including empty CRLF lines", () => {
  const all = { indent: "→", includeEmptyLines: true };
  assert.equal(indent("a\r\n\r\n \n\r", 1, all), "→a\r\n→\r\n→ \n→\r→");
  assert.equal(indent("", 2, all), "→→");
});
test("literal prefixes cannot interpolate the input", () => {
  for (const s of ["$&", "$$", "$'", "$`", "$1", "$<x>", "👍$&\n"]) {
    const p = s + s;
    assert.equal(indent("a\nb", 2, { indent: s }), p + "a\n" + p + "b");
  }
});
test("preserve long whitespace and Unicode content", () => {
  const gap = " ".repeat(100000);
  assert.equal(
    indent(gap + "\n" + gap + "x", 1, { indent: "|" }),
    gap + "\n|" + gap + "x",
  );
  assert.equal(indent("\ufeff\n\u200b\n😀", 1), "\ufeff\n \u200b\n 😀");
});
test("invalid inputs are rejected even for a zero count", () => {
  for (const count of [NaN, -1, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => indent("a", count), RangeError);
  for (const args of [[null], ["a", "1"], ["x", 0, { indent: false }]])
    assert.throws(() => indent(...args), TypeError);
});
