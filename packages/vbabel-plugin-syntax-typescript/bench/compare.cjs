"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  controls = "../../scripts/babel-syntax-conformance/";
const fixture = path.resolve(root, controls);
const upstream = "@babel/plugin-syntax-typescript",
  vpm = "vbabel-plugin-syntax-typescript";
function setup(name, seed, isTSX, parse = false) {
  return {
    name,
    make(side) {
      const factory = require(
        side === vpm ? root : path.join(fixture, "node_modules", upstream),
      ).default;
      const plugin = factory(
        { version: "7.29.0", assertVersion() {} },
        { isTSX },
        ".",
      );
      const parser = require(path.join(fixture, "node_modules/@babel/parser"));
      const source =
        "export const Menu = ({rows}: Props) => <nav>{rows.map(r => <Item key={r.id} {...r}/>)}</nav>";
      return () => {
        const state = { plugins: seed.slice() };
        plugin.manipulateOptions({}, state);
        if (parse)
          return parser.parse(source, {
            sourceType: "module",
            plugins: state.plugins,
          }).program.body[0].type;
        return state.plugins;
      };
    },
    validate(out) {
      if (parse) assert.equal(out, "ExportNamedDeclaration");
      else
        assert.deepEqual(out, [
          ...(seed.length ? ["decorators-legacy"] : []),
          "objectRestSpread",
          "classProperties",
          ...(isTSX ? ["jsx"] : []),
          [
            "typescript",
            { disallowAmbiguousJSXLike: undefined, dts: undefined },
          ],
        ]);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      setup("Enable TypeScript", [], false),
      setup(
        "Switch Flow and JSX to TSX",
        ["decorators-legacy", ["flow", { all: true }], ["jsx", {}]],
        true,
      ),
      setup("Configure and parse a TSX component", [], true, true),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vbabel-helper-plugin-utils/index.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
