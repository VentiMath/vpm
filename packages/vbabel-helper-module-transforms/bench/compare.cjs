"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  control = "../../scripts/babel-modules-conformance/";
const upstream = "@babel/helper-module-transforms",
  vpm = "vbabel-helper-module-transforms";
function measure(name, code, value) {
  return {
    name,
    make(side) {
      const api = require(
        side === vpm
          ? root
          : path.resolve(root, control, "node_modules", upstream),
      );
      const { commonjs, compile } = require(
        path.resolve(root, control, "commonjs.cjs"),
      );
      const plugin = commonjs(api);
      return () => compile(code, [plugin]).code;
    },
    validate(output) {
      const exports = {};
      Function(
        "exports",
        "require",
        output,
      )(exports, () => ({ __esModule: true, x: 3, default: 5 }));
      assert.equal(exports.read(), value);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      measure(
        "Default and named imports",
        'import x,{x as n} from "data"; export function read(){return x+n}',
        8,
      ),
      measure(
        "Live counter",
        "export let n = 0;export function read(){return ++n}",
        1,
      ),
      measure(
        "Re-export and namespace",
        'export {x} from "data";import * as lib from "data";export const read=()=>lib.x',
        3,
      ),
    ],
    files: [
      "index.cjs",
      "ast.cjs",
      "runtime.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vbabel-helper-validator-identifier/index.cjs",
      "../vbabel-helper-module-imports/index.cjs",
      control + "commonjs.cjs",
      control + "host.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
