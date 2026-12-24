"use strict";
const a = require("node:assert/strict");
const { withStack, open } = require("./fixture.cjs");
const menu = { hard: true, trim: false };

function compareLayouts(control, wrap) {
  // Deterministic mix of short labels, indentation and long component paths.
  const pieces = [
    "abc",
    "a",
    "b",
    "ccc",
    "    ",
    "Ω",
    "日本",
    "◆",
    "blue",
    "  ",
    "λ",
    "𝐴",
    "  ",
    "long-label",
    "something-here-45",
    "    ",
    "1.3",
    "abcd",
    "a b c",
    " ",
  ];
  let state = 3429;
  function pick(n) {
    state = (state * 48271) % 2147483647;
    return state % n;
  }
  let count = 0;
  for (const options of [
    menu,
    { hard: true },
    {},
    { wordWrap: false },
    { wordWrap: false, trim: false },
    { trim: false },
    { hard: true, wordWrap: false },
  ]) {
    for (let i = 0; i < 4800; i++) {
      const label = Array.from(
        { length: pick(12) + 1 },
        () => pieces[pick(pieces.length)],
      ).join(" ");
      const cols = 2 + pick(15);
      a.equal(
        wrap(label, cols, options),
        control(label, cols, options),
        JSON.stringify({ label, cols, options }),
      );
      count++;
    }
  }
  return count;
}

withStack(
  ["fast-string-width", "fast-wrap-ansi"],
  async ({ load, screens }) => {
    const { wrapAnsi: control } = await open(require, "fast-wrap-ansi");
    const { wrapAnsi: wrap } = await open(load, "fast-wrap-ansi");
    const count = compareLayouts(control, wrap);
    const styles = [
      ["\x1b[36m", "\x1b[39m"],
      ["\x1b[1m", "\x1b[22m"],
      ["\x1b[2m", "\x1b[22m"],
      ["\x1b]8;;https://example.org/docs\x07", "\x1b]8;;\x07"],
    ];
    let styled = 0;
    for (const [start, end] of styles)
      for (const label of [
        "Set up components",
        "Install",
        "Select a theme",
        "Continue?",
        "src/components/buttons",
      ]) {
        for (let cols = 4; cols <= 34; cols++) {
          const text = start + label + end;
          a.equal(
            wrap(text, cols, menu),
            control(text, cols, menu),
            JSON.stringify([text, cols]),
          );
          styled++;
        }
      }
    const family = "👨‍👩‍👧‍👦";
    const label = "A" + family + "Bcd";
    a.ok(!control(label, 4, menu).includes(family));
    a.equal(wrap(label, 4, menu), "A" + family + "B\ncd");
    const widths = [
      10, 12, 14, 16, 17, 18, 19, 20, 22, 25, 26, 29, 32, 36, 40, 42, 55, 80,
    ];
    await screens(widths);
    console.log(
      count,
      "generated wraps,",
      styled,
      "styled wraps and",
      widths.length,
      "Clack transcripts matched. Joined family glyph correction verified.",
    );
  },
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
