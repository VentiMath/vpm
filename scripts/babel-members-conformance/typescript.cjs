"use strict";
const assert = require("node:assert/strict");
const { rebind } = require("../native-run-conformance/fixture.cjs");
const {
  babel,
  stack,
  upstream,
  candidate,
  evaluate,
} = require("./features-host.cjs");
const actual = candidate("vbabel-plugin-transform-typescript").default;
const presetFile =
  require.resolve("../babel-plugin-utils-conformance/node_modules/@babel/preset-typescript");
const preset = require(presetFile).default;
const original = stack(upstream);
const integration = stack(
  candidate("vbabel-helper-create-class-features-plugin"),
  candidate("vbabel-plugin-transform-class-properties").default,
);
integration.plugins[1] = candidate(
  "vbabel-plugin-transform-private-methods",
).default;
integration.typescript = actual;
const suite = require("./class-cases.cjs");
console.log(
  suite.compare(integration),
  "class transformations with the VPM TypeScript, fields and private methods plugins",
);
console.log(
  suite.compare({ ...original, typescript: actual }),
  "class transformations with the control class plugins",
);
const common = candidate("vbabel-plugin-transform-modules-commonjs").default;
const host = { configFile: false, babelrc: false, sourceMaps: true };
function run(plugin, source, options = {}, more = []) {
  return babel.transformSync(source, {
    ...host,
    filename: options.isTSX ? "panel.tsx" : "item.ts",
    plugins: [[plugin, options], ...more],
  });
}
let compared = 0;
function same(source, options = {}, more = []) {
  const before = run(original.typescript, source, options, more);
  const after = run(actual, source, options, more);
  assert.equal(after.code, before.code, source);
  assert.equal(after.map.mappings, before.map.mappings, source);
  babel.parseSync(after.code, { ...host, parserOpts: { plugins: ["jsx"] } });
  compared++;
  return after.code;
}
for (const onlyRemoveTypeImports of [true, false]) {
  for (const src of [
    "import type {A} from 'a';export const fn=(x:A)=>x;",
    "import {A,B,type C} from 'x';import 'side-effect';export const f=(b:B):C=>A(b)",
    "import type Foo from 'foo';export {Foo};",
    "import {x,type T} from 'm';export type {x};",
    "import {type A} from 'a';side()",
    "import {} from 'a';export {};",
    "import {X} from 'a';export {type X, y} from 'b';",
    "import * as T from 't';export type Point=T.Point;",
    "import {f} from 'm';export type Handler=typeof f;",
    "import A from 'a';export {A as default};",
    "import {Base} from 'm'; interface I extends Base{} class View implements I{}",
    "import {type X} from 'a'; import Y from 'y';function test(Y:X){return Y};",
    "import {V} from 'v';export const value=(V as unknown as number)!",
    "import {C} from 'c';export class D extends C<string>{override foo() {}}",
    "import A from 'a';export default (a:A)=>import('./a');",
  ])
    same(src, { onlyRemoveTypeImports });
  for (const src of [
    "import React from 'react';import type {T} from 't';const x=<div/>",
    "import React from 'react';const fn=(x:React.Node)=>x",
    "import {Foo,Bar} from 'a';const v=<Foo<number> n={1} />",
    "import * as UI from 'components';const el=<><UI.Title/><UI.Panel /></>",
    "const Box=<T,>(p:{items:T[]})=><p>{p.items[0] as string}</p>",
    "/** @jsx h */ import {h} from 'ui';export const el=<span />",
  ])
    same(src, { isTSX: true, onlyRemoveTypeImports });
}
same("import {h,Fragment} from 'ui';export const el=<><span/></>", {
  isTSX: true,
  jsxPragma: "h",
  jsxPragmaFrag: "Fragment",
});
for (const source of [
  "interface Row{label:string} type Rows=readonly Row[];export const names=(rows:Rows):string[]=>rows.map(r=>r.label)",
  "declare global{interface Window{field:number}}export {};",
  "declare module '*.css' {const item: string; export default item} declare const env:string;export type {env};",
  "type P=number; const P=2; export {P};",
  "declare const raw:unknown;export {raw}",
  "function pick(x:number):number;function pick(x:string):string;function pick(x:unknown){return x}",
  "abstract class View<T>{ abstract id:T;abstract render():void; protected title?:string;readonly active=true; [key:string]:unknown }",
  "class Row{ #n!:number; id?:string; public x:number; private initialized=1; }",
  "class Q<T>{constructor(protected readonly q:T){}get value():T{return this.q}}",
  "const items=[1,2] as const; const {length:n}:ReadonlyArray<number>=items",
  "const x=<number>raw; let next!:string;const y=((x as number)!) satisfies number",
  "function fn<T>(this:Map<string,T>,key?:string,...rest:T[]):T{return this.get(key!)!}",
  "const f=<T>(a:T):T=>a; const id=f<number>; const y=f?.<string>('b')",
  "const v=new Map<string,number>();const x=tag<string>`a`;",
  "const f=({x}:{x:number},[y]:[number])=>x+y",
  "const a=2;\n\ntype Temp=string;\n\n/** docs */\nexport interface A{a:string}\nexport function test(v:Temp){return v}",
  "/** annotation */ type Data={id:number};export type {Data}",
])
  same(source);
same("class C{declare id:number;optional?:string;value!:number}", {
  allowDeclareFields: true,
});
const compiled = same(
  "export class Entry{constructor(public readonly value:number=2){} is(x:unknown): x is number {return x===this.value}}",
  {},
  [common],
);
const mod = {};
Function("exports", compiled)(mod);
assert.equal(new mod.Entry().is(2), true);
for (const src of ["class C{declare a:string}", "const x: = 1"])
  for (const p of [actual, original.typescript])
    assert.throws(() => run(p, src));
for (const src of [
  "enum A{a}",
  "namespace A{export const val=1}",
  "import x = require('x');x()",
  "export = 1",
])
  assert.throws(
    () => run(actual, src),
    /Unsupported TypeScript runtime construct/,
  );

let calls = 0;
const wrapped = rebind(presetFile, {
  "@babel/plugin-transform-typescript": {
    __esModule: true,
    default(...args) {
      calls++;
      return actual(...args);
    },
  },
}).default;
for (const [filename, source] of [
  [
    "screen.tsx",
    "import type {Row} from './a';export const render=(r:Row)=><div>{r.label}</div>",
  ],
  ["model.ts", "export class Item {constructor(public label:string){}}"],
  ["lib.mts", "export const id=<T,>(x:T)=>x"],
  ["util.cts", "const key:string='key';"],
]) {
  const use = (p) =>
    babel.transformSync(source, { ...host, filename, presets: [p] });
  const base = use(preset),
    result = use(wrapped);
  assert.equal(base.code, result.code);
  assert.equal(base.map.mappings, result.map.mappings);
}
assert.ok(calls > 0, "the real preset must load the VPM transform");
for (const body of [
  "if(true){const x=8;super()}",
  "const go=(x:number)=>super();go(8)",
]) {
  const source =
    "class B{}class C extends B{constructor(public x:number){" +
    body +
    "}}out.value=new C(1).x";
  assert.equal(evaluate(run(original.typescript, source).code), 8);
  assert.equal(evaluate(run(actual, source).code), 1);
}
for (const src of [
  "export type * from './m'",
  "export default interface Options{}",
]) {
  assert.equal(run(original.typescript, src).code, "");
  assert.equal(run(actual, src).code, "export {};");
}
console.log(
  compared,
  "code and source map comparisons, four preset paths, shadowed parameters, module markers and diagnostics passed",
);
