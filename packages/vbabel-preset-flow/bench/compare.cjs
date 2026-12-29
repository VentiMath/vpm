"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/pirates-conformance/flow-control/";
const req = require("node:module").createRequire(
  resolve(root, controls + "package.json"),
);
const upstream = "@babel/preset-flow",
  vpm = "vbabel-preset-flow";
const source =
  "/* @flow */ import type {API} from 'jscodeshift'; module.exports=(file: File,api: API): string=>api.jscodeshift(file.source).toSource();";
const plain =
  "module.exports=(file,api)=>api.jscodeshift(file.source).toSource();";
function measure(name, mode) {
  return {
    name,
    make(side) {
      const preset = (side === vpm ? require(root) : req(upstream)).default;
      let api;
      const core = req("@babel/core");
      req("@babel/core").transformSync("", {
        configFile: false,
        babelrc: false,
        presets: [
          function capture(host) {
            api = host;
            return { plugins: [] };
          },
        ],
      });
      const config = {
        configFile: false,
        babelrc: false,
        filename: "change.js",
        presets: [preset],
      };
      if (mode === "setup")
        return () => preset(api, { all: true, allowDeclareFields: false }, ".");
      if (mode === "filename")
        return () =>
          preset(api, { ignoreExtensions: false }, ".").overrides[0].test(
            "change.tsx",
          );
      return () => core.transformSync(source, config).code;
    },
    validate(value) {
      if (mode === "setup")
        assert.deepEqual(value.plugins[0][1], {
          all: true,
          allowDeclareFields: false,
        });
      else if (mode === "filename") assert.equal(value, false);
      else
        assert.equal(
          value,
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
      measure("Configure Flow", "setup"),
      measure("Configure and filter TSX", "filename"),
      measure("Compile a typed codemod", "compile"),
    ],
    files: [
      "bench/compare.cjs",
      "index.cjs",
      "PROVENANCE.json",
      "package.json",
      "../vbabel-helper-plugin-utils/index.cjs",
      "../vbabel-plugin-transform-flow-strip-types/index.cjs",
      "../vbabel-plugin-syntax-flow/index.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
