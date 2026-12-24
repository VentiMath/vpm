"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const slice = require("vslice-ansi");
test("one callable through both module systems", async () => {
  assert.equal((await import("vslice-ansi")).default, slice);
  assert.throws(() => slice(null, 0), TypeError);
});
test("padding and bounds", () => {
  assert.equal(slice(" ".repeat(240), 0, 27), " ".repeat(27));
  assert.equal(slice("ios", -1, 2), "io");
  assert.equal(slice("sync", 3, 1), "");
  assert.equal(slice("sync", 2), "nc");
  assert.equal(slice("a\tb\n", 1, 2), "\tb");
});
test("all start and end positions select complete cells", () => {
  const cells = [
    ["a", 1],
    ["⌚", 2],
    ["👩🏻‍🔧", 2],
    ["e\u0301", 1],
    ["中", 2],
    ["🇺🇸", 2],
    ["!", 1],
  ];
  const text = cells.map(([v]) => v).join("");
  for (let start = 0; start <= 12; start++)
    for (let end = start; end <= 12; end++) {
      let pos = 0,
        expected = "";
      for (const [value, size] of cells) {
        if (pos >= start && pos + size <= end) expected += value;
        pos += size;
      }
      assert.equal(slice(text, start, end), expected);
    }
});
test("style within a grapheme never detaches its combining character", () => {
  const label = "a\x1b[31m\u0301b\x1b[0m";
  assert.equal(slice(label, 0, 1), "a\x1b[31m\u0301\x1b[39m");
  assert.equal(slice(label, 1), "\x1b[31mb\x1b[0m");
});
test("replace foreground independently from background and intensity", () => {
  const label = "\x1b[1;31;48;5;0ma\x1b[38;2;0;2;0mbc\x1b[0md";
  assert.equal(
    slice(label, 1, 2),
    "\x1b[1m\x1b[38;2;0;2;0m\x1b[48;5;0mb\x1b[49m\x1b[39m\x1b[22m",
  );
  assert.equal(slice(label, 3), "d");
  assert.equal(slice("\x1b[1;2maaa", 1, 2), "\x1b[1m\x1b[2ma\x1b[22m");
  assert.equal(slice("\x1b[32m\x1b[39m", 0), "");
});
test("OSC 8 metadata, delimiters and resets survive clipping", () => {
  for (const [begin, end] of [
    ["\x1b]", "\x07"],
    ["\x1b]", "\x1b\\"],
    ["\x9d", "\x9c"],
  ]) {
    const open = begin + "8;id=42;https://example.org/a;b?c=d" + end,
      close = begin + "8;;" + end;
    const label = open + "a\x1b[0mbc" + close + "d";
    assert.equal(slice(label, 1, 2), open + "b" + close);
    assert.equal(slice(label, 3), "d");
  }
});
test("only inner cursor commands are carried across", () => {
  assert.equal(slice("\x1b[2Ja\x1b[3Abc", 0, 2), "a\x1b[3Ab");
  assert.equal(slice("\x1b[2Ja\x1b[3Abc", 1), "bc");
});
