"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/babel-language-conformance/";
const { samples } = require(baseFor("examples.cjs"));
function baseFor(file) {
  return path.join(root, base, file);
}
const upstream = "@babel/parser",
  vpm = "vbabel-parser";
const source = require("node:module").createRequire(baseFor("package.json"));
function positions(node, out = []) {
  if (Array.isArray(node)) for (const n of node) positions(n, out);
  else if (node?.type) {
    if (!node.type.startsWith("TS") || node.expression)
      out.push([node.start, node.end, node.type]);
    for (const v of Object.values(node)) positions(v, out);
  }
  return out;
}
const codemod = [
  "interface Options { readonly onSubmit?: (id: number) => void; items: Row<Entry>[] }",
  "borderRadius: theme.tokens['shape']",
  "const rows = memo<Column<Item>[]>(() => [], []);",
  "const load = () => import('./app');",
].join("\n");
const cases = [
  ...samples,
  [
    "TSX codemod source",
    codemod,
    { sourceType: "module", plugins: ["typescript", "jsx"] },
  ],
].map(([name, text, opts]) => {
  const expected = positions(source(upstream).parse(text, opts)).sort();
  return {
    name,
    make(side) {
      const { parse } = side === upstream ? source(upstream) : require(root);
      return () => parse(text, opts);
    },
    validate(tree) {
      assert.deepEqual(positions(tree).sort(), expected);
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
      "jsx.cjs",
      "scanner.cjs",
      base + "examples.cjs",
      base + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
