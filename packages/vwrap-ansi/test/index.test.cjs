"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const wrap = require("vwrap-ansi");
test("import, require, unbounded and narrow output", async () => {
  assert.equal((await import("vwrap-ansi")).default, wrap);
  assert.equal(
    wrap("  sync    ios \r\n  android\n", Infinity),
    "sync    ios\nandroid\n",
  );
  assert.equal(wrap("ab", 0, { hard: true }), "a\nb");
  assert.equal(wrap("a👩🏿‍🚀b", 1, { hard: true }), "a\n👩🏿‍🚀\nb");
  assert.throws(() => wrap(null, 1), TypeError);
});
test("word limits, hard clipping and full rows are different policies", () => {
  assert.equal(wrap("a bbbbbbb", 3), "a\nbbbbbbb");
  assert.equal(wrap("a bbbbbbb", 3, { hard: true }), "a b\nbbb\nbbb");
  const options = Object.freeze({ hard: true, wordWrap: false, trim: false });
  assert.equal(wrap("abc  defgh", 3, options), "abc\n  d\nefg\nh");
  assert.equal(wrap("  abc   def  ", 3, { wordWrap: false }), "abc\ndef");
  assert.equal(wrap("a  b", 1, { trim: false, hard: true }), "a\n \n \nb");
});
test("tab stops account for styles, wide clusters, repeated tabs and line changes", () => {
  const label = "\x1b[36m東京\x1b[39m";
  assert.equal(
    wrap(label + "\ta\tb\r\ne\u0301\tc", 40, { trim: false }),
    label + "    a       b\né       c",
  );
  assert.equal(
    wrap("12345678\t\t0", 40, { trim: false }),
    "12345678" + " ".repeat(16) + "0",
  );
  assert.equal(wrap("abcde\t123", 8, { trim: false }), "abcde   \n123");
});
test("nested SGR style and truecolor can continue across hard breaks", () => {
  const a = "\x1b[1m",
    b = "\x1b[38;2;0;6;8m";
  assert.equal(
    wrap(a + b + "abcd\x1b[0m", 2, { hard: true }),
    a + b + "ab\x1b[39m\x1b[22m\n" + a + b + "cd\x1b[0m",
  );
});
test("link target bytes are preserved and never counted as text", () => {
  const open = "\x1b]8;id=7;https://example.org/e\u0301\tp\x1b\\",
    close = "\x1b]8;;\x1b\\";
  assert.equal(
    wrap(open + "go now" + close, 3),
    open + "go" + close + "\n" + open + "now" + close,
  );
});
test("untrimmed hard wraps retain every glyph and space", () => {
  const raw = "    this  👩‍💻 and 🇨🇦 is e\u0301 東京 spaced  ";
  for (let i = 1; i < 25; i++)
    assert.equal(
      wrap(raw, i, { trim: false, hard: true }).replaceAll("\n", ""),
      raw.normalize(),
    );
});
