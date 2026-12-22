"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "entities",
  vpm = "ventities";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  [
    "math and HTML",
    "decodeHTML",
    "a &lt; b &amp; &NotEqualTilde; &#x1F34F; &notin;",
  ],
  ["attribute", "escapeAttribute", '<svg title="A & B">'],
  ["plain statement", "decodeHTML", "Find the number of possible outcomes."],
].map(([name, key, text]) => {
  const expected = control(upstream)[key](text);
  return {
    name,
    make(line) {
      const fn = load(line)[key];
      return () => fn(text);
    },
    validate(x) {
      assert.equal(x, expected);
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
      "decode.cjs",
      "escape.cjs",
      "names.json",
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
