"use strict";
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { join } = require("node:path");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const plugin = candidate("vbabel-plugin-transform-flow-strip-types");
const samples = [
  "const id = x => x",
  "export const n: number = 9;",
  "import 'effects'; import type A from 'a'; import {type B, typeof C, keep} from 'd'; export type {B}; keep();",
  "import {type A} from 'a';import {} from 'b';",
  "import typeof Lib from './lib'; export type * from './a';",
  "export opaque type Id = string; declare var name: string;",
  "type Store<T> = {|+value:T|}; interface Input { name: string }",
  "class Box<T> extends Base<T> implements Has<T> { +name:T; b; c:T=init(); #d: number; get():T{return this.c} }",
  "class Options { declare quiet:boolean; defaultValue=true; }",
  "function apply<T>(this: C, x?:T, y: number=3):T{return (x:T)}",
  "const n = ((f(): T): U);",
  "const test=(s:mixed): boolean %checks=>typeof s==='number'",
  "const el = <Menu<T> items={values} />;",
  "const v = [make<T>(n), read?.<T>(n),new Box<T>(n)]",
  "function run(file: File, api: API):string { const j=api.jscodeshift; return j(file.source).toSource(); }",
  "const check = (x: ?number = null) => x ?? 42;",
  "const bad: = 5;",
  "export default function<T>(x:T):T{return x}",
  "const m: number = 1; // retain me",
  "class A { field; static thing; }",
  "const foo = ((n: number) => (n: number))(7)",
];
for (const dir of ["flow-control", "worker-control"]) {
  const req = createRequire(join(__dirname, dir, "package.json"));
  const core = req("@babel/core");
  const upstream = req("@babel/plugin-transform-flow-strip-types").default;
  const setup = {
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ["jsx"] },
  };
  function transform(input, options, fn) {
    try {
      return {
        code: core.transformSync(input, { ...setup, plugins: [[fn, options]] })
          .code,
      };
    } catch (e) {
      if (e.reasonCode) return { syntax: e.reasonCode, pos: e.pos };
      if (e.message.includes("requireDirective")) return { missing: true };
      if (e.message.includes("allowDeclareFields")) return { declare: true };
      throw e;
    }
  }
  let checks = 0;
  for (const src of samples)
    for (const prefix of [
      "",
      "// @flow strict-local\n",
      "/* @noflow */ ",
      "/* keep @flow weak rest */ ",
    ])
      for (const opts of [
        {},
        { requireDirective: true },
        { allowDeclareFields: true },
        { all: true },
      ]) {
        const input = prefix + src;
        assert.deepEqual(
          transform(input, opts, plugin.default),
          transform(input, opts, upstream),
          input + " " + JSON.stringify(opts),
        );
        checks++;
      }
  const original = req("@babel/preset-flow").default;
  const swapped = rebind(req.resolve("@babel/preset-flow"), {
    "@babel/plugin-transform-flow-strip-types": plugin,
  }).default;
  const code =
    "/* @flow */ type Item={value:number}; let calls=0; function next():Item{calls++;return {value:6}};module.exports=[((next():Item):Item).value,calls]";
  for (const preset of [original, swapped]) {
    const source = core.transformSync(code, {
      ...setup,
      filename: "change.js",
      presets: [preset],
    }).code;
    const mod = {};
    require("node:vm").runInNewContext(source, { module: mod });
    assert.deepEqual([...mod.exports], [6, 1]);
  }
  for (const token of ["@flowish", "dev@flow.test", "@flow-ops"]) {
    const input = "// " + token + "\nlet n:T;";
    assert.deepEqual(
      transform(input, { requireDirective: true }, plugin.default),
      { missing: true },
    );
    assert.ok(transform(input, {}, plugin.default).code.includes(token));
    assert.ok(transform(input, { requireDirective: true }, upstream).code);
  }
  console.log(
    req("@babel/plugin-transform-flow-strip-types/package.json").version,
    checks,
    "transform comparisons, preset execution and directive boundaries passed",
  );
}
const exercise = require("./exercise.cjs");
assert.deepEqual(exercise("chain", "flow"), exercise("control", "flow"));
console.log("jscodeshift JS Flow, TS and TSX workers matched");
