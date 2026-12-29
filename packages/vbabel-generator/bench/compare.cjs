"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/babel-language-conformance/";
const { samples } = require(path.join(root, base, "examples.cjs"));
const upstream = "@babel/generator",
  vpm = "vbabel-generator";
const source = require("node:module").createRequire(
  path.join(root, base, "package.json"),
);
const { parse } = source("@babel/parser");
const ignore = new Set(["loc", "start", "end", "extra", "comments", "errors"]);
const shape = (tree) =>
  JSON.stringify(tree, (k, v) => (ignore.has(k) ? undefined : v));
const cases = samples.map(([name, text, options], index) => {
  const ast = parse(text, options);
  const expected = shape(ast);
  const mapped = index === 1;
  const opts = { sourceFileName: "input.ts", sourceMaps: mapped };
  return {
    name: name + (mapped ? " with map" : ""),
    make(side) {
      const { generate } = side === upstream ? source(upstream) : require(root);
      return () => {
        const result = generate(ast, opts, text);
        return { code: result.code, map: result.map };
      };
    },
    validate(result) {
      assert.equal(shape(parse(result.code, options)), expected);
      if (mapped) {
        assert.ok(result.map.mappings.length);
        assert.equal(result.map.sourcesContent[0], text);
      }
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
      "types.cjs",
      "../vgen-mapping/index.cjs",
      "../vtrace-mapping/index.cjs",
      base + "examples.cjs",
      base + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
