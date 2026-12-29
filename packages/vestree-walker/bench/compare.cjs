"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const fixture = "../../scripts/build-edits-conformance/";
const {
  rollup,
  tree,
  current,
} = require("../../../scripts/build-edits-conformance/rollup.cjs");
const assert = require("node:assert/strict");
const upstream = "estree-walker",
  vpm = "vestree-walker";
const cases = [false, true].map((async) => ({
  name: async ? "Async identifier scan" : "Identifier scan",
  async,
  async make(line) {
    const lib = line === upstream ? await current() : require("../index.cjs");
    const program = tree(12);
    let n = 0;
    const visitors = {
      enter(node) {
        if (node.type === "Identifier") n++;
      },
    };
    return async
      ? async () => {
          n = 0;
          await lib.asyncWalk(program, visitors);
          return n;
        }
      : () => {
          n = 0;
          lib.walk(program, visitors);
          return n;
        };
  },
  validate(count) {
    assert.equal(count, 108);
  },
}));
cases.push({
  name: "Rollup scope construction",
  async make(line) {
    const { attachScopes } = rollup(
      line === upstream ? await current() : require("../index.cjs"),
    );
    return () => attachScopes(tree(8));
  },
  validate(scope) {
    assert.equal(Object.keys(scope.declarations).length, 24);
    assert.ok(scope.contains("lift7"));
  },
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
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      fixture + "rollup.cjs",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
