"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const a = require("vinquirer-ansi");

test("ESM and CommonJS expose the same seven controls", async () => {
  const esm = await import("vinquirer-ansi");
  assert.equal(Object.keys(a).length, 7);
  for (const key of Object.keys(a)) assert.equal(esm[key], a[key]);
  assert.equal(
    a.cursorHide + a.cursorLeft + a.cursorShow,
    "\x1b[?25l\x1b[G\x1b[?25h",
  );
});
test("relative moves distinguish omitted, zero and negative row counts", () => {
  assert.equal(a.cursorDown() + a.cursorUp(3), "\x1b[1B\x1b[3A");
  for (const rows of [-3, 0, -0])
    assert.equal(a.cursorUp(rows) + a.cursorDown(rows), "");
});
test("absolute column and row are zero based, including the first row", () => {
  assert.equal(a.cursorTo(0), "\x1b[1G");
  assert.equal(a.cursorTo(1, 0), "\x1b[1;2H");
  assert.equal(a.cursorTo(79, 23), "\x1b[24;80H");
});
test("erase the current row then climb, ending at the left edge", () => {
  assert.equal(a.eraseLines(-1), "");
  assert.equal(a.eraseLines(0), "");
  for (const n of [1, 2, 15, 16, 17, 128, 4096]) {
    const expected = Array(n).fill("\x1b[2K").join("\x1b[1A") + "\x1b[G";
    assert.equal(a.eraseLines(n), expected);
  }
  assert.equal(a.eraseLines(1_000_000).length, 7_999_999);
  assert.throws(() => a.eraseLines(1_000_001), RangeError);
});
test("invalid controls fail before coercion, rounding or repetition", () => {
  for (const x of [
    null,
    NaN,
    Infinity,
    -Infinity,
    0.1,
    2 ** 53,
    "0\x1b[2J",
    {
      toString() {
        throw Error("coerced");
      },
    },
  ]) {
    for (const f of [a.cursorDown, a.cursorUp, a.cursorTo, a.eraseLines])
      assert.throws(() => f(x), RangeError);
    assert.throws(() => a.cursorTo(1, x), RangeError);
  }
  for (const x of [-1, Number.MAX_SAFE_INTEGER, undefined])
    assert.throws(() => a.cursorTo(x), RangeError);
});
