"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vcsstools-css-color-parser",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const cases = [
  ["Calendar chip", "#1976d2"],
  ["RGB with opacity", "rgba(25, 118, 210, .64)"],
  ["OKLCH", "oklch(55% .18 265)"],
  ["Relative channel", "rgb(from #1976d2 calc(r / 2) g b)"],
  ["Mix with white", "color-mix(in srgb, #1976d2 60%, white)"],
].map(([name, css]) => {
  function make(line) {
    const isControl = line === upstream;
    const load = isControl ? control : require,
      prefix = isControl ? "@csstools/" : "vcsstools-";
    const { color } = isControl ? reference : candidate;
    const node = load(prefix + "css-parser-algorithms").parseComponentValue(
      load(prefix + "css-tokenizer").tokenize({ css }),
    );
    return () => color(node);
  }
  const expected = make(upstream)();
  assert.ok(expected);
  return {
    name,
    make,
    validate(v) {
      assert.equal(v.colorNotation, expected.colorNotation);
      assert.equal(v.alpha, expected.alpha);
      for (let i = 0; i < 3; i++)
        assert.ok(Math.abs(v.channels[i] - expected.channels[i]) < 1e-6);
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
      "../vcss-color-keywords/index.json",
      "../vcss-color-keywords/index.cjs",
      "../vcsstools-css-calc/index.cjs",
      "../vcsstools-color-helpers/index.cjs",
      "../vcsstools-css-parser-algorithms/index.cjs",
      "../vcsstools-css-tokenizer/index.cjs",
      "channels.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
