"use strict";
const test = require("node:test");
const a = require("node:assert/strict");
const { wrapAnsi: wrap } = require("vfast-wrap-ansi");
const width = require("vfast-string-width");
const strip = require("vstrip-ansi");
const menu = Object.freeze({ hard: true, trim: false });

test("ESM, CJS and ordinary wrapping", async () => {
  a.equal((await import("vfast-wrap-ansi")).wrapAnsi, wrap);
  a.equal(wrap("theme selection", 5), "theme\nselection");
  a.equal(wrap("hello  world", 4, menu), "hell\no  w\norld");
  a.equal(wrap("ab cd ef", 4, { wordWrap: false }), "ab c\nd ef");
  a.equal(wrap(" ab cd   ", 4), "ab\ncd");
  a.equal(wrap(" abc   ", 3, { wordWrap: false }), "abc\n");
  a.equal(wrap("  \r\nab\n\n", 5, menu), "  \nab\n\n");
  a.equal(wrap("cafe\u0301", 4, menu), "café");
  a.equal(wrap("", 1), "");
});
test("no terminal columns, or a prefix using all available cells", () => {
  a.equal(wrap(" text  here ", undefined, menu), " text  here ");
  a.equal(wrap("a界b", 0, menu), "a\n界\nb");
  a.equal(wrap("a界b", -9, menu), "a\n界\nb");
  a.equal(wrap("a界b", 1, menu), "a\n界\nb");
  a.equal(wrap("  check   ", 2, menu), "  \nch\nec\nk \n  ");
});
test("a hard break preserves whole glyphs and every visible character", () => {
  for (const glyph of [
    "👨‍👩‍👧‍👦",
    "👩🏿‍🔬",
    "🇨🇦",
    "☀️",
    "e\u0301",
    "1️⃣",
    "🇯🇵",
    "🏳️‍🌈",
    "界",
  ]) {
    const line = "A" + glyph + "Bcd";
    const value = wrap(line, 4, menu);
    a.equal(
      value.split("\n")[0],
      ("A" + glyph + "B" + (width(glyph) === 1 ? "c" : "")).normalize(),
    );
    for (let limit = 1; limit <= 9; limit++) {
      const result = wrap(line, limit, menu);
      a.equal(result.replaceAll("\n", ""), line.normalize());
      a.ok(result.includes(glyph.normalize()));
      for (const row of result.split("\n")) {
        a.ok(row.length);
        a.ok(width(row) <= limit || row === glyph.normalize());
      }
    }
  }
});
test("links close at each break and their original target and terminator survive", () => {
  for (const end of ["\x07", "\x1b\\", "\x9c"]) {
    const open = "\x1b]8;id=test;https://example.org/e\u0301?q=a%20b" + end,
      close = "\x1b]8;;" + end;
    const linked = (part) => open + part + close;
    a.equal(
      wrap(linked("hello world"), 4, menu),
      [linked("hell"), linked("o wo"), linked("rld")].join("\n"),
    );
  }
});
test("styles close before guides and resume without losing other attributes", () => {
  const bold = "\x1b[1m",
    red = "\x1b[31m",
    fg = "\x1b[39m",
    intensity = "\x1b[22m";
  a.equal(
    wrap(bold + red + "foo bar" + fg + intensity, 4, menu),
    bold +
      red +
      "foo " +
      fg +
      intensity +
      "\n" +
      bold +
      red +
      "bar" +
      fg +
      intensity,
  );
  for (const color of ["\x1b[38;5;59m", "\x1b[38;2;0;255;0m"]) {
    a.equal(
      wrap(color + "abcde\x1b[0m", 3, menu),
      color + "abc" + fg + "\n" + color + "de\x1b[0m",
    );
  }
  a.equal(wrap(red + "abc" + fg + "def", 3, menu), red + "abc" + fg + "\ndef");
  a.equal(wrap(red + "abc\x1b[0mdef", 3, menu), red + "abc\x1b[0m\ndef");
  a.equal(wrap("a\x1b[2Kbcd", 2, menu), "a\x1b[2Kb\ncd");
});
test("a caller's existing line breaks survive, inserted breaks balance the active style", () => {
  a.equal(
    wrap("\x1b[31mab\n123456\x1b[39m", 3, menu),
    "\x1b[31mab\n123\x1b[39m\n\x1b[31m456\x1b[39m",
  );
});
test("spaces, colors, accents and links stay aligned as a prompt narrows", () => {
  const label =
    "  \x1b[36m◆\x1b[39m  Setup  \x1b]8;;https://example.org\x07Tools👩🏿‍🔬\x1b]8;;\x07  項目 café";
  for (let n = 2; n <= 40; n++) {
    const lines = wrap(label, n, menu).split("\n");
    a.equal(strip(lines.join("")), strip(label));
    for (const line of lines) a.ok(width(line) <= n, JSON.stringify([n, line]));
  }
});
