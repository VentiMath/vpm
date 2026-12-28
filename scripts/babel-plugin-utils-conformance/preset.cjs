"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const babel = require("@babel/core");
const control = require("@babel/preset-typescript").default;
const subject = candidate("vbabel-preset-typescript").default;

function compile(preset, filename, code, options = {}, extra = {}) {
  return babel.transformSync(code, {
    filename,
    babelrc: false,
    configFile: false,
    sourceMaps: true,
    presets: [[preset, options]],
    ...extra,
  });
}
let matches = 0;
function same(...args) {
  const a = compile(control, ...args),
    b = compile(subject, ...args);
  assert.equal(b.code, a.code, args[1]);
  assert.equal(b.map.mappings, a.map.mappings, args[1]);
  matches++;
  return b.code;
}
function refusal(...args) {
  const failure = (p) => {
    try {
      compile(p, ...args);
    } catch (e) {
      return [e.code, e.reasonCode, e.pos];
    }
    assert.fail("unexpected acceptance: " + args[1]);
  };
  assert.deepEqual(failure(subject), failure(control));
}
const simple =
  "import {type Key, id} from './api';export const get=(v:Key)=>id<number>(v)";
for (const name of ["worker.ts", "view.tsx", "library.mts"]) {
  for (const opts of [
    {},
    { onlyRemoveTypeImports: true },
    { allowDeclareFields: true },
  ]) {
    same(name, simple, opts);
    same(
      name,
      "export class Record<T>{value?:T;constructor(public readonly id:number){}}",
      opts,
    );
  }
}
same(
  "component.tsx",
  "import React from 'react';export const Render=<T,>({n}:{n:T})=><Cell<T> n={n} />",
);
same("jsx.tsx", "import {h,F} from 'ui';const el=<><Panel /></>", {
  jsxPragma: "h",
  jsxPragmaFrag: "F",
});
same(
  "source.d.ts",
  "declare module 'p' {export const a: string;} export interface Ref{}",
);
same("worker.TS", "const k=3");
same("misc.js", "const text=':number'");
same("misc.js", "export const id = (v:string) => v", {
  ignoreExtensions: true,
});
same("component.custom", "export const n= <Cell />", {
  allExtensions: true,
  isTSX: true,
});
same("worker.ts", "const x = <number>raw");
same("worker.mts", "export const id=<T,>(n:T)=>n");
for (const file of ["worker.mts", "worker.cts"]) {
  refusal(file, "export const v=<T>(n:T)=>n");
  refusal(file, "const n = <number>raw");
}
refusal("worker.js", "const n:number=3;");
refusal("worker.ts", "const elem=<Cell/>");
refusal("worker.ts", "const n = <number>raw", {
  allExtensions: true,
  disallowAmbiguousJSXLike: true,
});
for (const spec of [
  "./child.ts",
  "../panel.tsx",
  "./x.mts",
  "./x.cts",
  "./X.TS",
  "./file.d.mts",
  "./a.d.ts",
  "./file.d.json.ts",
  "./lib.js",
  "package/path.ts",
  "/abs/thing.ts",
  "./m.ts?raw",
]) {
  const source =
    "import '" +
    spec +
    "';export * from '" +
    spec +
    "';export {x} from '" +
    spec +
    "'; const load=()=>import('" +
    spec +
    "');";
  same("source.ts", source, { rewriteImportExtensions: true });
}
same("source.ts", "const dynamic=(file:string)=>import(file)", {
  rewriteImportExtensions: true,
});
same(
  "source.ts",
  "import './m.ts';const load=()=>import('./m.tsx')",
  { rewriteImportExtensions: true },
  { parserOpts: { createImportExpressions: true } },
);
same("normal.ts", "import './original.ts';const load=()=>import('./m.mts')");
function execute(preset, source, opts) {
  const { code } = compile(preset, "worker.cts", source, opts);
  const names = [];
  const target = {};
  Function("exports", "require", code).call(target, target, (name) => {
    names.push(name);
    return { a: 3 };
  });
  const first = target.n;
  target.inc?.();
  return {
    names,
    first,
    last: target.n,
    root: target.root === target,
    keys: Object.keys(target).sort(),
  };
}
for (const source of [
  "export const root=this;export let n:number=1;export function inc(){n++}",
  "import {a} from './a.ts';export const n:number = a+2",
  "export const n=3; export {n as other}",
  "exports.root=this;exports.n=42 as number;",
]) {
  const a = execute(control, source, { rewriteImportExtensions: true });
  const b = execute(subject, source, { rewriteImportExtensions: true });
  assert.deepEqual(b, a, source);
}
console.log(
  matches,
  "code and mapping matches, seven syntax rejection checks and four executable CTS comparisons passed",
);
