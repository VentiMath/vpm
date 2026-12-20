"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = path.resolve(root, "../../scripts/diff-conformance");
require(path.join(fixture, "check-controls.cjs")).check();
require("../../../scripts/check-bun.cjs");
const rows = (prefix, count) =>
  Array.from({ length: count }, (_, i) => prefix + " " + i + "\n").join("");
const context = rows("Lemma", 100);
const original = rows("Old", 300),
  revised = rows("New", 300);
const unchanged = (value, count) => ({
  value,
  count,
  added: false,
  removed: false,
});
const replacement = (a, b, count) => [
  { value: a, count, added: false, removed: true },
  { value: b, count, added: true, removed: false },
];
const cases = [
  ...require(path.join(fixture, "bench-cases.json")),
  {
    mode: "diffLines",
    name: "section line replacement",
    a: "Heading\nx = 1\nEnd",
    b: "Heading\nx = 2\nEnd",
    expected: [
      unchanged("Heading\n", 1),
      ...replacement("x = 1\n", "x = 2\n", 1),
      unchanged("End", 1),
    ],
  },
  {
    mode: "diffLines",
    name: "201-line section with one edit",
    a: context + "before\n" + context,
    b: context + "after\n" + context,
    expected: [
      unchanged(context, 100),
      ...replacement("before\n", "after\n", 1),
      unchanged(context, 100),
    ],
  },
  {
    mode: "diffLines",
    name: "disjoint 300-line sections",
    a: original,
    b: revised,
    expected: replacement(original, revised, 300),
  },
].map((c) => ({
  name: c.name,
  make(file) {
    const api = require(file);
    return () => api[c.mode || "diffWords"](c.a, c.b);
  },
  validate(value) {
    assert.deepEqual(value, c.expected);
  },
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: path.join(fixture, "node_modules/diff/libcjs/index.js"),
    vpm: path.join(root, "index.cjs"),
    cases,
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      "../../scripts/diff-conformance/check-controls.cjs",
      "../../scripts/diff-conformance/bench-cases.json",
      "../../scripts/diff-conformance/provenance.json",
      "../../scripts/diff-conformance/package-lock.json",
      "../../scripts/diff-conformance/node_modules/diff",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
