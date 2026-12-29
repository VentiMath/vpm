"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/babel-types-conformance/";
const req = require("node:module").createRequire(
  resolve(root, controls, "package.json"),
);
const upstream = "@babel/template",
  vpm = "vbabel-template",
  parser = req("@babel/parser");
function api(side) {
  return side === vpm
    ? require(root).createTemplate(parser)
    : req(upstream).default;
}
const t = req("@babel/types");
function item(name, prepare) {
  const expected = JSON.stringify(prepare(api(upstream))());
  return {
    name,
    make: (side) => prepare(api(side)),
    validate: (actual) => assert.equal(JSON.stringify(actual), expected),
  };
}
const cases = [
  item("Reuse a named statement template", (a) => {
    const build = a.statement("const NAME = load(INPUT);"),
      values = { NAME: t.identifier("View"), INPUT: t.stringLiteral("panel") };
    return () => build(values);
  }),
  item("Reuse tagged member and argument substitutions", (a) => {
    const receiver = t.identifier("panel"),
      value = t.identifier("label");
    return () => a.expression.ast`${receiver}.render(${value})`;
  }),
  item("Build a helper program with comments", (a) => {
    const src =
      "/* helper */ function wrap(fn, ctx){return function(arg){return fn.call(ctx,arg)}}";
    return () => a.program.ast(src, { preserveComments: true });
  }),
  item("Compile and fill a fresh TSX template", (a) => {
    const opts = { plugins: ["typescript", "jsx"] },
      values = { TEXT: t.identifier("label") };
    return () => a.expression("<Box title={TEXT} />", opts)(values);
  }),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "../vbabel-types/index.cjs",
      "../vbabel-types/operations.cjs",
      "../vbabel-types/schema.json",
      controls + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
