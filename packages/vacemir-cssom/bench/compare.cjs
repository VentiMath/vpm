"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "cssom/package.json",
);
const vpm = "vacemir-cssom",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const palette =
  ":root{" +
  Array.from(
    { length: 128 },
    (_, i) => "--shade-" + i + ":rgb(12, " + i + ", 23);",
  ).join("") +
  "}";
const button =
  ".day:not([disabled]){display:grid;background-color:#1976d2;color:white;padding: 2px 6px}";
const tasks = [
  [
    "Insert and delete rule",
    (c) => {
      const s = new c.CSSStyleSheet();
      return () => {
        s.insertRule(button, 0);
        const result = s.cssRules[0].style.backgroundColor;
        s.deleteRule(0);
        return result;
      };
    },
  ],
  [
    "Theme variables",
    (c) => () =>
      c.parse(palette).cssRules[0].style.getPropertyValue("--shade-127"),
  ],
  [
    "Media and style text",
    (c) => () => c.parse("@media screen{" + button + "}").cssRules[0].cssText,
  ],
  [
    "Animation rules",
    (c) => () =>
      c.parse("@keyframes reveal{from{opacity:0}to{opacity:1}}").cssRules[0]
        .cssText,
  ],
  [
    "Read rule list",
    (c) => {
      const s = c.parse(button.repeat(20));
      return () => {
        let size = 0;
        for (const r of s.cssRules) size += r.style.color.length;
        return size;
      };
    },
  ],
];
const cases = tasks.map(([name, fn]) => {
  const expected = fn(reference)();
  assert.ok(expected);
  return {
    name,
    make(line) {
      return fn(line === upstream ? reference : candidate);
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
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
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
      fixture + "cssom/package-lock.json",
      "../vcssstyle/index.cjs",
      "../vcssstyle/values.cjs",
      "../vcss-tree/grammar.cjs",
      "../vasamuzakjp-css-color/index.cjs",
      "../vcss-tree/syntax.cjs",
      "../vcsstools-css-tokenizer/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
