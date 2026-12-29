"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/babel-language-conformance/";
const { samples } = require(path.resolve(root, base, "examples.cjs"));
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "@babel/traverse",
  vpm = "vbabel-traverse",
  { parse } = source("@babel/parser");
function inspect(walk, tree) {
  const result = [0, 0, 0, 0];
  walk(tree, {
    CallExpression() {
      result[0]++;
    },
    ReferencedIdentifier(p) {
      result[1]++;
      if (p.scope.getBinding(p.node.name)) result[2]++;
    },
    Scope(p) {
      result[3] += Object.keys(p.scope.bindings).length;
    },
  });
  return result;
}
const cases = samples.map(([name, text, opts], index) => {
  const expected = inspect(source(upstream).default, parse(text, opts));
  const warm = index === 1;
  return {
    name: (warm ? "Repeat traversal · " : "Parse and traverse · ") + name,
    make(side) {
      const walk = (side === upstream ? source(upstream) : require(root))
        .default;
      const cached = warm ? parse(text, opts) : null;
      return () => inspect(walk, cached || parse(text, opts));
    },
    validate(result) {
      assert.deepEqual(result, expected);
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
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "visitors.cjs",
      "scope.cjs",
      "../vbabel-types/index.cjs",
      "../vbabel-types/operations.cjs",
      "../vbabel-types/schema.json",
      "../vbabel-helper-globals/index.cjs",
      base + "examples.cjs",
      base + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
