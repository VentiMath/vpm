"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vbidi-js",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
// Compare the paragraph metadata the caller reads. Upstream also computes visual levels.
const tasks = [
  ["English label", "Calendar"],
  ["Arabic heading", "(١٢) مسائل الرياضيات"],
  ["Mixed formula", "(𝜋) = 3.14159 — تقريب"],
  ["Isolate and Hebrew", "\u2066Topic A\u2069: שלום"],
  ["Long numeric prefix", "123.0 + ".repeat(64) + "س"],
  ["Multiline", "Lesson 2\nשלום\n١٢ العربية\n".repeat(12)],
].map(([name, text]) => [
  name,
  (factory) => {
    const bidi = factory();
    return () => bidi.getEmbeddingLevels(text).paragraphs;
  },
]);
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
      "classes.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
