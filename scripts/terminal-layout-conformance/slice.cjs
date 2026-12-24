"use strict";
const assert = require("node:assert/strict");
const { candidate, load, ionic } = require("./callers.cjs");
const slice = candidate("vslice-ansi");
const modern = require("slice-ansi").default;
const legacy = require("slice-ansi-app");
let spans = 0,
  rows = 0,
  calls = 0;
for (const text of [
  "",
  "abc",
  " ",
  "copy ios",
  "e\u0301cole",
  "東京 x",
  "🌟 A",
  "🔧 sync",
  "a👨‍👩‍👦b",
  "🇨🇦 foo",
  "1️⃣2",
  "x\ty\n",
  "🐈‍⬛🐾",
  "👩🏾‍💻 UTF-8",
]) {
  for (const [open, close] of [
    ["", ""],
    ["\x1b[32m", "\x1b[39m"],
    ["\x1b[1m\x1b[94m", "\x1b[39m\x1b[22m"],
    ["\x1b[38;2;4;0;122m", "\x1b[0m"],
    ["\x1b]8;;https://example.org\x07", "\x1b]8;;\x07"],
  ]) {
    const raw = open + text + close;
    for (let start = 0; start <= 10; start++)
      for (let end = start; end <= 12; end++) {
        assert.equal(
          slice(raw, start, end),
          modern(raw, start, end),
          JSON.stringify({ raw, start, end }),
        );
        spans++;
      }
  }
}
const reference = require(ionic);
const alternative = load(ionic, {
  "slice-ansi": (...args) => {
    calls++;
    return slice(...args);
  },
});
for (const n of [0, 1, 2, 9, 40, 120, 256]) {
  const fill = " ".repeat(n);
  for (let i = 0; i <= n; i++)
    assert.equal(slice(fill, 0, i), legacy(fill, 0, i));
  for (const ch of [" ", ".", "-"]) {
    const names = [
      "ios",
      "android",
      "\x1b[32madd\x1b[39m",
      "試験",
      "e\u0301",
      "👩🏾‍💻",
      "",
    ];
    assert.deepEqual(
      alternative.generateFillSpaceStringList(names, n, ch),
      reference.generateFillSpaceStringList(names, n, ch),
    );
    rows++;
  }
}
for (const options of [
  {},
  { headers: ["Platform", "Result"] },
  { headers: ["ID", "Message"], hsep: "", vsep: "" },
]) {
  const data = [
    ["iOS", "updated"],
    ["\x1b[32mAndroid\x1b[39m", "copy\nbuild"],
    ["工具", "sync"],
  ];
  assert.equal(
    alternative.columnar(data, options),
    reference.columnar(data, options),
  );
  rows++;
}
assert.ok(calls > 0);
console.log({ spans, rows, calls });
