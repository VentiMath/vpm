"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve, join } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/babel-expression-conformance/";
const fixture = resolve(root, controls, "node_modules");
const upstream = "@babel/helper-skip-transparent-expression-wrappers",
  vpm = "vbabel-helper-skip-transparent-expression-wrappers";
const load = (side) => require(side === vpm ? root : join(fixture, upstream));
function nodeCase(name, types) {
  return {
    name,
    make(side) {
      const skip = load(side).skipTransparentExprWrapperNodes;
      const nodes = types.map((type) => ({
        type,
        expression: { type: "Identifier" },
      }));
      let i = 0;
      return () => skip(nodes[i++ & 3]).type;
    },
    validate(type) {
      assert.equal(type, "Identifier");
    },
  };
}
const pathCase = {
  name: "Babel path through assertion and non-null",
  make(side) {
    const skip = load(side).skipTransparentExprWrappers;
    const parser = require(join(fixture, "@babel/parser")),
      traverse = require(join(fixture, "@babel/traverse")).default;
    let rootPath;
    traverse(parser.parse("(record as Row)!;", { plugins: ["typescript"] }), {
      TSNonNullExpression(path) {
        rootPath = path;
      },
    });
    assert.equal(skip(rootPath).node.name, "record");
    return () => skip(rootPath).node.name;
  },
  validate(name) {
    assert.equal(name, "record");
  },
};
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      nodeCase("Unwrapped identifiers", Array(4).fill("Identifier")),
      nodeCase("Typed expressions", [
        "TSAsExpression",
        "TSNonNullExpression",
        "TSSatisfiesExpression",
        "TSAsExpression",
      ]),
      pathCase,
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
