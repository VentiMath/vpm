"use strict";
const assert = require("node:assert/strict");
const {
  candidate,
  fromCore,
  rebind,
  configure,
  parse,
  transform,
} = require("./harness.cjs");
const own = candidate("vbabel-plugin-syntax-typescript").default;
const ref = require("@babel/plugin-syntax-typescript").default;
const cases = [
  ["interface A<T>{ value:T } export type B = A<string>;", {}],
  ["const tuple=[1,2] as const satisfies readonly number[]", {}],
  ["export class Cache<T>{ private value?:T; read(){return this.value!} }", {}],
  [
    "type Handler = (e:Event) => void; const render = <View />",
    {},
    "UnexpectedToken",
  ],
  ["const n=<number>raw", {}],
  ["const val: string;", { dts: true }],
  ["const val: string;", { dts: false }, "DeclarationMissingInitializer"],
  ["const App = <T,>(p:T) => <Cell data={p} />", { isTSX: true }],
  ["const x=<List<Item> items={data} />", { isTSX: true }],
  ["const menu = <><a>{n as number}</a></>", { isTSX: true }],
  [
    "const identity=<T>(p:T)=>p",
    { disallowAmbiguousJSXLike: true },
    "ReservedArrowTypeParam",
  ],
  ["const identity=<T,>(p:T)=>p", { disallowAmbiguousJSXLike: true }],
  [
    "const v=<number>x",
    { disallowAmbiguousJSXLike: true },
    "ReservedTypeAssertion",
  ],
  ["const broken: = 42", {}, "UnexpectedToken"],
];
let parsed = 0;
for (const seed of [
  [],
  ["flow", "jsx"],
  [["flow", { all: true }], "decorators-legacy", ["jsx", {}]],
]) {
  for (const [code, options, reason] of cases) {
    const a = configure(own, seed, options),
      b = configure(ref, seed, options);
    assert.deepEqual(a, b);
    const observed = parse(code, a);
    assert.deepEqual(observed, parse(code, b));
    assert.equal(observed.rejected, reason, code);
    parsed++;
  }
}
// With a pre-existing TypeScript entry, appending flags cannot change how Babel parses the file.
for (const [code, options, before, after] of [
  [
    "const n:number;",
    { dts: true },
    "DeclarationMissingInitializer",
    undefined,
  ],
  [
    "const id=<T>(x:T)=>x",
    { disallowAmbiguousJSXLike: true },
    undefined,
    "ReservedArrowTypeParam",
  ],
  [
    "const n=<number>raw;",
    { disallowAmbiguousJSXLike: true },
    undefined,
    "ReservedTypeAssertion",
  ],
]) {
  for (const entry of [
    "typescript",
    ["typescript", { dts: false, disallowAmbiguousJSXLike: false }],
  ]) {
    assert.equal(
      parse(code, configure(ref, [entry], options)).rejected,
      before,
    );
    const actual = configure(own, [entry], options);
    assert.deepEqual(actual, configure(own, actual, options));
    assert.equal(parse(code, actual).rejected, after);
  }
}

// Exercise the real transform through the preset. Record invocations to detect
// a caller that accidentally resolves the control instead of the packed plugin.
const seen = [];
const substitute = {
  __esModule: true,
  default(api, options, dir) {
    const plugin = own(api, options, dir);
    return {
      ...plugin,
      manipulateOptions(...args) {
        seen.push(options);
        return plugin.manipulateOptions(...args);
      },
    };
  },
};
const tsTransform = rebind(
  fromCore.resolve("@babel/plugin-transform-typescript"),
  {
    "@babel/plugin-syntax-typescript": substitute,
  },
);
const preset = rebind(fromCore.resolve("@babel/preset-typescript"), {
  "@babel/plugin-transform-typescript": tsTransform,
}).default;
const base = fromCore("@babel/preset-typescript").default;
const transforms = [
  ["a.ts", "type Index = number; export const i:Index = 42"],
  ["a.ts", "const n = <number>raw"],
  ["a.ts", "export enum Status {Done, Pending}"],
  ["a.ts", "export namespace Lib {export const name:string='A'}"],
  ["b.tsx", "const Row = <T,>(props:T) => <td>{props as any}</td>"],
  [
    "b.tsx",
    "import type { V } from './v'; export const Panel=(v:V)=><PanelBody {...v}/>",
  ],
  ["c.mts", "export const n = <number>raw", true],
  ["c.mts", "export const id = <T>(x:T) => x", true],
  ["c.mts", "export const id = <T,>(x:T) => x"],
  ["d.cts", "const n = <number>raw", true],
  ["d.cts", "const n:number = 42"],
  ["bad.ts", "const a: = 42", true],
];
for (const [filename, code, reject = false] of transforms) {
  const count = seen.length;
  const observed = transform(code, filename, [], [preset]);
  assert.equal(seen.length, count + 1, filename);
  assert.deepEqual(observed, transform(code, filename, [], [base]));
  assert.equal(Boolean(observed.rejected), reject, filename);
}
console.log(
  parsed,
  "parser comparisons,",
  transforms.length,
  "preset comparisons and 6 duplicate-mode regressions checked.",
);
