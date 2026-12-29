"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/pirates-conformance/ast-control/";
const req = require("node:module").createRequire(
  resolve(root, controls + "package.json"),
);
const upstream = "recast",
  vpm = "vrecast";
const parser = {
  parse(text) {
    return req("@babel/parser").parse(text, {
      sourceType: "module",
      plugins: ["typescript", "jsx"],
      tokens: true,
    });
  },
};
const source =
  "type Props = {label:string};\nexport const Row = ({label}:Props) => <Badge density='compact' label={label} />;\n";
function measure(name, rows, edit) {
  const input = Array.from({ length: rows }, (_, i) =>
    source.replaceAll("Props", "Props" + i).replace("Row", "Row" + i),
  ).join("");
  return {
    name,
    make(side) {
      const api = side === vpm ? require(root) : req(upstream);
      const visitor = {
        visitJSXAttribute(p) {
          if (p.node.name.name === "density") p.node.name.name = "size";
          return false;
        },
      };
      return () => {
        const tree = api.parse(input, { parser });
        if (edit) api.visit(tree, visitor);
        return api.print(tree).code;
      };
    },
    validate(out) {
      assert.equal(out, edit ? input.replaceAll("density", "size") : input);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("Round trip one TSX component", 1, false),
      measure("Rename one JSX prop", 1, true),
      measure("Rename props in 12 components", 12, true),
    ],
    files: [
      "bench/compare.cjs",
      "index.cjs",
      "generate.cjs",
      "package.json",
      "PROVENANCE.json",
      "../vast-types/index.cjs",
      "../vast-types/schema.cjs",
      "../vast-types/paths.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
