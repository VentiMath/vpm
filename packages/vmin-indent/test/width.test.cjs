"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const width = require("vmin-indent");
test("callable entry points agree", async () => {
  assert.equal((await import("vmin-indent")).default, width);
  assert.equal(width("  Score\n\t Team\n    Round 1"), 2);
});
test("blank lines and tabs each follow the caller's counting rules", () => {
  for (const sep of ["\n", "\r\n", "\r", "\u2028", "\u2029"]) {
    assert.equal(width("   A" + sep + " " + sep + "\tB" + sep), 1);
    assert.equal(width("   A" + sep + "B" + sep + "  C"), 0);
    assert.equal(width("  " + sep + "\t" + sep), 0);
  }
  assert.equal(width(""), 0);
  assert.equal(width("    last   "), 4);
});
test("only ASCII spaces and tabs before non-whitespace set a margin", () => {
  assert.equal(width("\u00a0x\n  y"), 2);
  assert.equal(width("\uFEFF  x\n  \u3000\n\t\t\t🖋"), 3);
  assert.equal(width(" \u200b\n  z"), 1);
});
test("wide margins and many lines do not require argument spreading", () => {
  assert.equal(width(" ".repeat(100000) + "x"), 100000);
  assert.equal(width("  y\n".repeat(200000) + "\tz"), 1);
  assert.equal(width("a\n" + "  b\n".repeat(200000)), 0);
});
test("non-string input is rejected", () => {
  for (const value of [null, 42, [" name"], {}])
    assert.throws(() => width(value), TypeError);
});
test("mixed separators and whitespace retain the narrowest line", () => {
  assert.equal(width("   a\r\n\t\tb\u2028 c\n  d\r  e\u2029   f"), 1);
  assert.equal(width("   a\r\n\t\tb\r\n   c\r\n"), 2);
  assert.equal(width("  a\r\n\t\tb\rplain"), 0);
});
