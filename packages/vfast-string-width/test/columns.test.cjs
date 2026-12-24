"use strict";
const test = require("node:test");
const a = require("node:assert/strict");
const columns = require("vfast-string-width");

test("the default import and require expose the same function", async () => {
  a.equal((await import("vfast-string-width")).default, columns);
  a.equal(columns(""), 0);
  a.equal(columns("Install components?"), 19);
});
test("colors, cursor controls, and both OSC 8 link terminators are zero width", () => {
  a.equal(columns("\x1b[2K\x1b[1;34mChoose\x1b[0m"), 6);
  for (const end of ["\x07", "\x1b\\"]) {
    const label =
      "\x1b]8;;https://example.org/docs" + end + "文档\x1b]8;;" + end;
    a.equal(columns(label), 4);
    a.equal(columns(label, { wideWidth: 1 }), 2);
  }
});
test("Clack borders, combined glyphs, flags and keycaps", () => {
  for (const [s, n] of [
    ["┌─◆─┐", 5],
    ["e\u0301", 1],
    ["ℹ️", 2],
    ["🇨🇦", 2],
    ["1️⃣", 2],
    ["👨‍👩‍👧‍👦", 2],
    ["👍🏽", 2],
    ["数学", 4],
    ["한글", 4],
  ])
    a.equal(columns(s), n, s);
});
test("all five settings are independent and may include zero and fractions", () => {
  const opts = Object.freeze({
    emojiWidth: 1.5,
    wideWidth: 3,
    regularWidth: 2,
    tabWidth: 4,
    controlWidth: 1,
  });
  const label = "A\t界👋🏿\n";
  a.equal(columns(label, opts), 11.5);
  a.equal(
    columns(label, {
      emojiWidth: 0,
      regularWidth: 0,
      wideWidth: 0,
      tabWidth: 0,
    }),
    0,
  );
  a.equal(columns(label), 13);
  a.equal(columns("👋🏿👋🏿", opts), 3);
});
test("reusing or changing options cannot leak state between measurements", () => {
  const opts = { tabWidth: 3 };
  a.equal(columns("a\tb", opts), 5);
  opts.tabWidth = 1;
  a.equal(columns("a\tb", opts), 3);
  a.equal(columns("a\tb"), 10);
  a.equal(columns("a".repeat(65537)), 65537);
});
