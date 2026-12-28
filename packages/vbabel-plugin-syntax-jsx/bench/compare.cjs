"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  controls = "../../scripts/babel-syntax-conformance/";
const fixture = path.resolve(root, controls);
const upstream = "@babel/plugin-syntax-jsx",
  vpm = "vbabel-plugin-syntax-jsx";
function setup(name, seed, parse = false) {
  return {
    name,
    make(side) {
      const factory = require(
        side === vpm ? root : path.join(fixture, "node_modules", upstream),
      ).default;
      const plugin = factory(
        { version: "7.29.0", assertVersion() {} },
        {},
        ".",
      );
      const parser = require(path.join(fixture, "node_modules/@babel/parser"));
      const source =
        "export const Menu = ({rows}) => <nav>{rows.map(r => <Item key={r.id} {...r}/>)}</nav>";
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
      else if (seed.length) assert.deepEqual(out, seed);
      else assert.deepEqual(out, ["jsx"]);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      setup("Enable JSX", []),
      setup("TypeScript already selected", [
        "decorators-legacy",
        "classProperties",
        ["typescript", { dts: false }],
      ]),
      setup("Configure and parse a JSX component", [], true),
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
