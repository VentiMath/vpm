"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const factory = require("vbidi-js"),
  { getEmbeddingLevels: read, firstStrong } = factory();
test("module entries and paragraph-only contract", async () => {
  assert.equal((await import("vbidi-js")).default, factory);
  assert.deepEqual(read(""), { paragraphs: [] });
  assert.equal(firstStrong("123 + 4 = 127"), null);
  // Regional indicator letters are strong L in the Unicode data.
  assert.equal(firstStrong("🇨🇦 שלום"), 0);
  assert.equal(firstStrong("➜ ١٢.٣ س"), 1);
  assert.equal(firstStrong("𝜋 = ٣"), 0);
  assert.equal(firstStrong("𐤀abc"), 1);
  assert.equal(firstStrong("\u200eא"), 0);
  assert.equal(firstStrong("\u061cabc"), 1);
  assert.equal(firstStrong("😃\u0301אב"), 1);
});
test("preserves logical UTF-16 offsets and every paragraph boundary", () => {
  assert.deepEqual(read("😀אב\nx\r\nس").paragraphs, [
    { start: 0, end: 4, level: 1 },
    { start: 5, end: 6, level: 0 },
    { start: 7, end: 7, level: 0 },
    { start: 8, end: 8, level: 1 },
  ]);
  for (const sep of ["\n", "\r", "\x1c", "\x1d", "\x1e", "\x85", "\u2029"]) {
    assert.deepEqual(
      read("123" + sep + "אב" + sep).paragraphs.map((x) => x.level),
      [0, 1],
    );
    assert.equal(firstStrong("123" + sep + "אב"), null);
  }
  assert.equal(read("...\u2028س").paragraphs[0].level, 1);
});
test("isolate spans do not supply the outer direction", () => {
  for (const start of ["\u2066", "\u2067", "\u2068"]) {
    assert.equal(firstStrong(start + "A\u2067ש\u2069B\u2069ع"), 1);
    assert.equal(firstStrong(start + "ع"), null);
    assert.equal(firstStrong("\u2069אב"), 1);
    assert.deepEqual(
      read(start + "A\nع").paragraphs.map((x) => x.level),
      [0, 1],
    );
  }
  assert.equal(
    firstStrong("\u2068".repeat(10000) + "ש" + "\u2069".repeat(10000) + "m"),
    0,
  );
});
test("forced levels override each paragraph and do not leak across calls", () => {
  for (const [dir, want] of [
    ["rtl", [1, 1]],
    ["ltr", [0, 0]],
    ["auto", [0, 1]],
  ])
    assert.deepEqual(
      read("x\nس", dir).paragraphs.map((p) => p.level),
      want,
    );
  const a = read("س");
  a.paragraphs[0].level = 0;
  assert.equal(read("س").paragraphs[0].level, 1);
});
