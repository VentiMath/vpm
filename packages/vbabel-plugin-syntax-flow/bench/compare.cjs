"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  control = "../../scripts/pirates-conformance/flow-control/";
const req = require("node:module").createRequire(
  resolve(root, control + "package.json"),
);
const upstream = "@babel/plugin-syntax-flow",
  vpm = "vbabel-plugin-syntax-flow";
function measure(name, seed, parse = false) {
  return {
    name,
    make(side) {
      const factory = (side === vpm ? require(root) : req(upstream)).default;
      const plugin = factory(
        { version: "7.29.0", assertVersion() {} },
        { all: true },
        ".",
      );
      const parser = req("@babel/parser");
      const input =
        "export const run = (file: File, api: API): string => api.jscodeshift(file.source).toSource()";
      return () => {
        const state = { plugins: seed.slice() };
        plugin.manipulateOptions({}, state);
        return parse
          ? parser.parse(input, {
              sourceType: "module",
              plugins: state.plugins,
            }).program.body[0].type
          : state.plugins;
      };
    },
    validate(value) {
      if (parse) assert.equal(value, "ExportNamedDeclaration");
      else
        assert.deepEqual(
          value,
          seed.includes("typescript")
            ? seed
            : [...seed, ["flow", { all: true, enums: undefined }]],
        );
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("Enable Flow with JSX", ["jsx"]),
      measure("Defer to TypeScript", ["jsx", "typescript"]),
      measure("Configure and parse a transform", ["jsx"], true),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vbabel-helper-plugin-utils/index.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
