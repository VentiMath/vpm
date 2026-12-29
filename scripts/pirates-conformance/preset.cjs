"use strict";
const { createRequire } = require("node:module"),
  { join } = require("node:path"),
  assert = require("node:assert/strict");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const vpm = candidate("vbabel-preset-flow").default;
const inputs = [
  "type T={n:number}; const n:T={n:1};",
  "/* @flow strict */ export const name = (value: string): string => value.trim();",
  "const n = run<T>(x);",
  "class C { declare id:string; count:number; run() {return this.count} }",
  "const n: = 1;",
  "import type {API} from 'jscodeshift'; module.exports=(file: File,api:API):string=>api.jscodeshift(file.source).toSource();",
];
const filenames = [
  undefined,
  "transform.js",
  "view.jsx",
  "change.ts",
  "view.tsx",
  "x.d.ts",
  "x.mts",
  "x.cts",
  "x.TSX",
];
for (const dir of ["flow-control", "worker-control"]) {
  const req = createRequire(join(__dirname, dir, "package.json"));
  const babel = req("@babel/core"),
    ref = req("@babel/preset-flow").default;
  let checks = 0;
  for (const filename of filenames)
    for (const source of inputs)
      for (const opts of [
        {},
        { all: true },
        { allowDeclareFields: true },
        { ignoreExtensions: false },
        { ignoreExtensions: true, all: false },
      ]) {
        function run(preset) {
          try {
            return {
              code: babel.transformSync(source, {
                configFile: false,
                babelrc: false,
                filename,
                presets: [[preset, opts]],
              }).code,
            };
          } catch (error) {
            if (error.reasonCode)
              return { reason: error.reasonCode, pos: error.pos };
            if (error.message.includes("allowDeclareFields"))
              return { error: "declare" };
            throw error;
          }
        }
        assert.deepEqual(
          run(vpm),
          run(ref),
          JSON.stringify({ source, filename, opts }),
        );
        checks++;
      }
  console.log(dir, checks, "Flow preset outputs and diagnostics matched");
}
const exercise = require("./exercise.cjs");
assert.deepEqual(exercise("chain", "preset"), exercise("control", "preset"));
console.log(
  "Real jscodeshift worker with the VPM presets matched all three transform modules",
);
