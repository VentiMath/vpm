"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vcss-tree",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const cases = [
  [
    "Button selector",
    (t) => () =>
      t.generate(
        t.parse("button.primary:not([disabled])", { context: "selectorList" }),
      ),
  ],
  [
    "Calendar grid",
    (t) => () =>
      !!t.lexer.matchProperty(
        "grid-template-columns",
        "repeat(7,minmax(0,1fr))",
      ).matched,
  ],
  [
    "Chip color",
    (t) => () => !!t.lexer.matchProperty("color", "#1976d2").matched,
  ],
  [
    "Declaration list",
    (t) => () =>
      t.generate(
        t.parse("color:#123;display:flex;gap:0.5rem", {
          context: "declarationList",
          parseValue: false,
        }),
      ),
  ],
  [
    "Invalid width",
    (t) => () => !!t.lexer.matchProperty("width", "-2px").matched,
  ],
].map(([name, fn]) => {
  const expected = fn(reference)();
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
      "syntax.cjs",
      "grammar.cjs",
      "../vmdn-data/css",
      "../vcsstools-css-tokenizer/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
