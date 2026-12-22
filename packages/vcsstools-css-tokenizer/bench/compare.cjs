"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vcsstools-css-tokenizer",
  upstream = "@csstools/css-tokenizer";
const reference = control(upstream),
  candidate = require("../index.cjs");
const cases = [
  ["Chart color", "rgb(34 107 173 / 80%)"],
  [
    "Theme fallback",
    "color-mix(in oklch, var(--chart-series-one, #2176d9) 65%, transparent)",
  ],
  [
    "Sizing expression",
    "clamp(1rem, calc((100% - 2 * var(--gutter, 12px)) / 3), 40rem)",
  ],
  [
    "Layered values",
    Array(8)
      .fill("linear-gradient(90deg, rgba(0,0,0,.1), /* shade */ var(--shadow))")
      .join(", "),
  ],
].map(([name, css]) => {
  const input = { css },
    expected = reference.tokenize(input);
  return {
    name,
    make(line) {
      const { tokenize } = line === upstream ? reference : candidate;
      return () => tokenize(input);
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
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
