"use strict";
const {
  candidate,
  rebind,
  fromCore,
  transform,
} = require("../babel-syntax-conformance/harness.cjs");
const { join, dirname } = require("node:path");
const wrappers = "@babel/helper-skip-transparent-expression-wrappers";
const annotate = "@babel/helper-annotate-as-pure";
const enumHost = fromCore.resolve("@babel/plugin-transform-typescript");
const optionalHost =
  require.resolve("@babel/plugin-transform-optional-chaining");

function callers(w, p) {
  const enums = rebind(join(dirname(enumHost), "enum.js"), {
    [wrappers]: w,
    [annotate]: p,
  });
  const ts = rebind(enumHost, { "./enum.js": enums }).default;
  const optional = rebind(optionalHost, {
    "@babel/core": fromCore("@babel/core"),
    [wrappers]: w,
  }).default;
  return (source, filename = "case.ts") =>
    transform(source, filename, [
      optional,
      [ts, { isTSX: filename.endsWith(".tsx") }],
    ]);
}
const reference = callers(require(wrappers), require(annotate));
const enums = [
  "export enum Colors {Red, Blue=Red+3, Green}",
  "enum Values { A=(2 as number), B=A << 1, C = B | 1 }",
  "enum Mode { A = 1 satisfies number, B = A + 1 }",
  "enum Level { A=(<number>42), B=A*2 }",
  'export enum Route { Root="/", Admin="/admin" }',
  "enum Flag { A, B } enum Flag { C = 4 }",
  "enum SideEffect { One = run(), Two = run() }",
  "enum UsesCall { A = (compute()?.x as number) }",
  "export const enum Size { A, B=3 }",
];
module.exports = { callers, reference, wrappers, annotate, enums, candidate };
