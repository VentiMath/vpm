"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vcsstools-css-calc",
  upstream = "@csstools/css-calc";
const reference = control(upstream),
  candidate = require("../index.cjs");
const cases = [
  ["Safe area", "calc(var(--inset, 0rem) + var(--spacing))"],
  ["Fluid typography", "clamp(1rem, 1.5vw, 1.5rem)"],
  ["Resolved layout", "calc((42px - 6px) / 2)"],
  ["Color channels", "rgb(calc(12 + 32) calc(90 * 0.5) 4 / 50%)"],
  ["Canonical angle", "calc(0.25turn + 30deg)"],
].map(([name, css]) => {
  const options = { toCanonicalUnits: true },
    expected = reference.calc(css, options);
  return {
    name,
    make(line) {
      const { calc } = line === upstream ? reference : candidate;
      return () => calc(css, options);
    },
    validate(value) {
      assert.equal(value, expected);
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
      ...[
        "../vcsstools-css-tokenizer/index.cjs",
        "../vcsstools-css-parser-algorithms/index.cjs",
      ],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
