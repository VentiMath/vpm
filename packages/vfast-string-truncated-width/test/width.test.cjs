"use strict";
const test = require("node:test"),
  a = require("node:assert/strict");
const size = require("vfast-string-truncated-width");
test("same callable on both entry points", async () => {
  a.equal((await import("vfast-string-truncated-width")).default, size);
});
test("fit, exact fit, no suffix room, and explicit suffix width", () => {
  a.deepEqual(size("ok", { limit: 2, ellipsis: "..." }), {
    index: 2,
    width: 2,
    truncated: false,
    ellipsed: false,
  });
  a.deepEqual(size("hello", { limit: 3, ellipsis: "…" }), {
    index: 2,
    width: 2,
    truncated: true,
    ellipsed: true,
  });
  a.deepEqual(size("hello", { limit: 2, ellipsis: "..." }), {
    index: 0,
    width: 0,
    truncated: true,
    ellipsed: false,
  });
  a.equal(
    size("hello", { limit: 4, ellipsis: "...", ellipsisWidth: 1 }).index,
    3,
  );
  a.deepEqual(size("", { limit: 0 }), {
    index: 0,
    width: 0,
    truncated: false,
    ellipsed: false,
  });
});
test("the prefix width is measured, including when a tab or wide glyph does not fit", () => {
  for (const text of ["x界!", "x🇺🇸!", "x\t!", "x👩🏿‍🔬!"])
    a.deepEqual(size(text, { limit: 3, ellipsis: "…" }), {
      index: 1,
      width: 1,
      truncated: true,
      ellipsed: true,
    });
  const text = "\x1b[1mA\x1b[0mXYZ";
  a.deepEqual(size(text, { limit: 1, ellipsis: "…" }), {
    index: 4,
    width: 0,
    truncated: true,
    ellipsed: true,
  });
});
test("control sequences consume offsets but occupy no columns", () => {
  for (const code of [
    "\x1b[1;34m",
    "\x9b?25l",
    "\x1b]8;;https://example.org\x07",
    "\x1b]8;;https://example.org\x1b\\",
    "\x1b[2K",
  ]) {
    const value = size(code + "abc", { limit: 2 });
    a.equal(value.width, 2);
    a.equal(value.index, code.length + 2);
  }
  a.equal(size("\x1b[31mred\x1b[0m", { limit: 3 }).index, 12);
  a.equal(size("abc\x1b[31").width, 3);
});
test("custom widths cover CJK, text, tabs, controls and emoji", () => {
  const options = {
    regularWidth: 3,
    wideWidth: 4,
    tabWidth: 6,
    controlWidth: 2,
    emojiWidth: 5,
  };
  a.equal(size("A語🚀\t\n", {}, options).width, 20);
  a.equal(size("e\u0301", {}, options).width, 3);
  a.equal(size("👍🏻♥️1️⃣", {}, options).width, 15);
  a.equal(size("\t\r\n", {}, { tabWidth: 0 }).width, 0);
});
test("prefix is a whole grapheme and has the reported width for every budget", () => {
  const clusters = [
    "A",
    "界",
    "👩🏿‍🔬",
    "🇯🇵",
    "1️⃣",
    "🛠️",
    "e\u0301",
    "╰",
    "한",
    "🧑‍💻",
    "👍🏽",
  ];
  for (let i = 0; i < clusters.length; i++) {
    const parts = [...clusters.slice(i), ...clusters.slice(0, i)];
    const text = parts.join("");
    const offsets = new Set([
      0,
      ...parts.map((_, j) => parts.slice(0, j + 1).join("").length),
    ]);
    for (const ellipsis of ["", "…", "界", "\x1b[2m...\x1b[0m"]) {
      for (let limit = 0; limit <= 24; limit++) {
        const r = size(text, { limit, ellipsis });
        a.ok(offsets.has(r.index));
        a.equal(r.width, size(text.slice(0, r.index)).width);
        a.ok(r.width + (r.ellipsed ? size(ellipsis).width : 0) <= limit);
        a.equal(r.truncated, size(text).width > limit);
      }
    }
  }
});
test("clusters are intact on both the prompt and mixed-script paths", () => {
  const borders = new Intl.Segmenter("en", { granularity: "grapheme" });
  for (const text of [
    "🇺🇸🇯🇵🇨🇦x",
    "👨‍👩‍👧‍👦X",
    "e\u0301y👍🏾✅",
    "Café 🎛️",
    "👩🏿‍🔬 Research",
    "他 🇯🇵漢",
    "1️⃣23",
    "क्‍ष गणित",
    "🇦🇧\u0301x",
    "가界",
  ]) {
    const valid = new Set([
      text.length,
      ...Array.from(borders.segment(text), (g) => g.index),
    ]);
    for (let limit = 0; limit < 20; limit++) {
      const r = size(text, { limit });
      a.ok(valid.has(r.index), text + " " + r.index);
      a.equal(size(text.slice(0, r.index)).width, r.width);
    }
  }
});
