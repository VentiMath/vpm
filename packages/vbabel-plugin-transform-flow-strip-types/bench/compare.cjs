"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  control = "../../scripts/pirates-conformance/flow-control/";
const req = require("node:module").createRequire(
  resolve(root, control + "package.json"),
);
const upstream = "@babel/plugin-transform-flow-strip-types",
  vpm = "vbabel-plugin-transform-flow-strip-types";
const typed = `// @flow
import type {File, API} from "jscodeshift";
type Name = string;
function rename(name: Name): Name {return (name: string).toUpperCase()}
module.exports = (file: File, api: API): string => {
 const j = api.jscodeshift;
 const tree=j(file.source);
 tree.find(j.Identifier).forEach(p => {p.node.name=rename(p.node.name)});
 return tree.toSource();
};`;
const plain = `function rename(name){return name.toUpperCase()}
module.exports = (file,api) => {
 const j = api.jscodeshift;
 const tree=j(file.source);
 tree.find(j.Identifier).forEach(p => {p.node.name=rename(p.node.name)});
 return tree.toSource();
};`;
function measure(name, input) {
  return {
    name,
    make(side) {
      const plugin = (side === vpm ? require(root) : req(upstream)).default;
      const core = req("@babel/core");
      const opts = { configFile: false, babelrc: false, plugins: [plugin] };
      return () => core.transformSync(input, opts).code;
    },
    validate(code) {
      assert.equal(
        code,
        req("@babel/core").transformSync(plain, {
          configFile: false,
          babelrc: false,
        }).code,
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
      measure("Compile a typed transform", typed),
      measure("Compile a plain JavaScript transform", plain),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vbabel-helper-plugin-utils/index.cjs",
      "../vbabel-plugin-syntax-flow/index.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
