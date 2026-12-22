"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "is-potential-custom-element-name",
  vpm = "vis-potential-custom-element-name";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === vpm ? require("../index.cjs") : control(upstream);
const tags = [
  "div",
  "span",
  "td",
  "input",
  "label",
  "documentmock",
  "html",
  "div",
];
const cases = [
  ["Ordinary HTML", tags, false],
  [
    "Candidate names",
    [
      "v-",
      "paper-sheet",
      "x-a-7",
      "card--note",
      "v.preview-grade",
      "a_-_",
      "x-q",
      "v-item-2",
    ],
    true,
  ],
  [
    "Unicode candidates",
    ["x-𝔭", "m-𝕍", "x-🧩", "m-π", "x-Ω", "m-数学", "x-ᚠ", "v-a·b"],
    true,
  ],
  [
    "Longer Unicode candidates",
    [
      "sheet-𝔭",
      "math-𝕍",
      "piece-🧩",
      "angle-π",
      "xΩ-note",
      "paper-数学",
      "runic-ᚠ",
      "math-a·b",
    ],
    true,
  ],
  [
    "Invalid candidates",
    ["A-note", "-tag", "x-T", "n-:", "x-1 ", "a-/", "-a-b", "paper-sheet\n"],
    false,
  ],
].map(([name, inputs, expected]) => ({
  name,
  make(line) {
    const check = load(line);
    for (const input of inputs) assert.equal(check(input), expected, input);
    let i = 0;
    return () => check(inputs[i++ & 7]);
  },
  validate(value) {
    assert.equal(value, expected);
  },
}));
cases.push({
  name: "jsdom HTML element creation",
  make(line) {
    control(upstream);
    require.cache[control.resolve(upstream)].exports = load(line);
    const d = new (control("jsdom").JSDOM)().window.document;
    let i = 0;
    return () => d.createElement(tags[i++ & 7]);
  },
  validate(el) {
    assert.ok(tags.includes(el.localName));
    assert.equal(el.namespaceURI, "http://www.w3.org/1999/xhtml");
  },
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "caller.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
