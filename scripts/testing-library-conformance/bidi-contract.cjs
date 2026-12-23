"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const make = require(directory("vbidi-js"));
const candidate = make(),
  controls = [
    require("bidi-js")(),
    require("./selector-current/node_modules/bidi-app")(),
  ];
const samples = [
  "",
  "שלום",
  "أمثلة",
  "x = 1",
  "…",
  "𝒜 + β",
  "0.123",
  "\u2066abc\u2069",
  "\u2067ع\u2069",
  "\u0300",
  "\u200f",
];
let total = 0;
for (const a of samples)
  for (const b of samples)
    for (const between of [" ", "\n", "\u2029", "\r\n"])
      for (const dir of ["ltr", "rtl", "auto"]) {
        const s = a + between + b;
        for (const orig of controls)
          assert.deepEqual(
            candidate.getEmbeddingLevels(s, dir).paragraphs,
            orig.getEmbeddingLevels(s, dir).paragraphs,
          );
        total++;
      }
for (const s of ["😀ש", "𐤀ABC"]) {
  for (const orig of controls)
    assert.equal(orig.getEmbeddingLevels(s).paragraphs[0].level, 0);
  assert.equal(candidate.getEmbeddingLevels(s).paragraphs[0].level, 1);
}
const name = require.resolve("bidi-js");
let calls = 0;
require.cache[name].exports = () => ({
  getEmbeddingLevels(...args) {
    calls++;
    return candidate.getEmbeddingLevels(...args);
  },
});
const { window } = new (require("jsdom").JSDOM)(
  '<main dir="ltr"><p dir="auto">42 שלום</p><bdi>𝒜 = 3</bdi><input dir="auto" value="١٢ العربية"></main>',
);
try {
  const d = window.document;
  assert.ok(d.querySelector("p").matches(":dir(rtl)"));
  assert.ok(d.querySelector("input").matches(":dir(rtl)"));
  assert.ok(d.querySelector("bdi").matches(":dir(ltr)"));
  assert.ok(calls >= 3);
} finally {
  window.close();
}
console.log(
  total,
  "paragraph comparisons per version, scalar corrections and jsdom direction queries passed",
);
