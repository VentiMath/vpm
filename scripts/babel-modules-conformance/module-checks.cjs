"use strict";
const assert = require("node:assert/strict");
const { compile, babel } = require("./host.cjs");
module.exports = async function check(plugin, controls) {
  const {
    default: strip,
  } = require("../babel-plugin-utils-conformance/node_modules/@babel/plugin-transform-typescript");
  function run(plugin, source, opts = {}, typescript = false) {
    const { code, map } = compile(source, [
      ...(typescript ? [strip] : []),
      [plugin, opts],
    ]);
    assert(map.mappings.length);
    const tree = babel.parseSync(code, {
      sourceType: "script",
      configFile: false,
      babelrc: false,
    });
    assert(!tree.program.body.some((s) => /^(Import|Export)/.test(s.type)));
    const reads = [],
      lib = {
        __esModule: true,
        default: 3,
        x: 5,
        fn: function () {
          return this === undefined;
        },
        plus: (n) => n + 1,
      };
    const output = {};
    const load = (name) => {
      reads.push(name);
      return name === "raw"
        ? function raw() {
            return 17;
          }
        : lib;
    };
    Function("exports", "module", "require", code).call(
      output,
      output,
      { exports: output },
      load,
    );
    const keys = Object.keys(output).sort();
    const snapshot = () =>
      keys.map((k) =>
        output[k] === output
          ? "self"
          : typeof output[k] === "function"
            ? "fn"
            : output[k],
      );
    const before = snapshot();
    lib.x = 11;
    const probe = output.probe?.();
    const after = snapshot();
    return { keys, marker: output.__esModule, before, probe, after, reads };
  }
  const fixtures = [
    "import 'one';import 'two';export const n=1;",
    "import item,{x as val} from 'lib';export const sum=item+val;export function probe(){return val}",
    "import * as lib from 'lib';export const n=lib.x;export function probe(){return lib.x}",
    "import {x} from 'lib';export {x as current};export default x;",
    "import {fn} from 'lib';export const check=fn();export function probe(){return fn?.()}",
    "import {fn} from 'lib';export function probe(){return fn\u0060tag\u0060}",
    "export {x as alias, default as thing} from 'lib';",
    "export * from 'lib';export const x=15;",
    "export * from 'lib';export * from 'another';",
    "const value=5;export {value as 'not-simple'};",
    "export let n=1;export {n as other};export function probe(){return n++}",
    "export let a,b;export function probe(){[a,b]=[3,5];return a+b}",
    "export let n=1;export default n; export function probe(){++n;return n}",
    "export const {n,arr:[v]}={n:3,arr:[2]};",
    "export const top=this;export const nested=(()=>this)();export function probe(){return ({run(){return !!this}}).run()}",
    "export default class Page { run(){} }",
    "export function read(name){return name} export function probe(){return read(3)}",
    "export default function(n){return n}",
    "export const name=1;export {name as default};",
    "import {x} from 'lib';export function probe(){const f=(x)=>x; return [f(3),x]}",
    "import {x} from 'lib';export function probe(){return {x}}",
    "import {x} from 'lib';export function probe(){let answer=0;for(const x of [1,2])answer+=x;return answer+x}",
    "import f from 'raw';export function probe(){return f()}",
    "export const Object = 7;export function probe(){return Object}",
    "export const exports=1, require=3; export function probe(){return exports + require}",
  ];

  let runs = 0;
  for (const baseline of controls) {
    const shadow = fixtures.find((src) => src.includes("const Object"));
    assert.throws(() => run(baseline, shadow), ReferenceError);
    assert.equal(run(plugin, shadow).probe, 7);
    for (const code of fixtures) {
      if (code === shadow) continue;
      for (const opts of [
        {},
        { lazy: true },
        { strict: true },
        { loose: true },
      ]) {
        const expected = run(baseline, code, opts);
        const actual = run(plugin, code, opts);
        assert.deepEqual(actual, expected, code + " " + JSON.stringify(opts));
        runs++;
      }
    }
    for (const opts of [
      { importInterop: "node" },
      { importInterop: "none" },
      { noInterop: true },
      { importInterop: () => "node" },
      { enumerableModuleMeta: true },
      { allowTopLevelThis: true },
    ]) {
      for (const code of [fixtures[1], fixtures[2], fixtures[14]]) {
        assert.deepEqual(
          run(plugin, code, opts),
          run(baseline, code, opts),
          code,
        );
        runs++;
      }
    }
  }
  console.log(runs, "CommonJS executions matched across two controls");

  const typed = [
    "import {x} from 'lib'; type N=typeof x;export const value:N=x;",
    "import {x} from 'lib'; type N=typeof x;export const read=(a:N)=>a;export function probe(){return read(x)}",
    "import type {Props} from 'types';import {x} from 'lib';export function probe(p?:Props){return x}",
    "import {x} from 'lib';export type View = typeof x;export const item={x}",
  ];
  for (const src of typed) {
    const result = run(plugin, src, {}, true);
    assert.deepEqual(result, run(controls[1], src, {}, true));
    assert.deepEqual(result.reads, ["lib"]);
  }
  const view = compile(
    'import Item from "items";import {Title} from "view"; export default ()=><Item><Title /></Item>',
    [plugin],
    { parserOpts: { plugins: ["jsx"] } },
  ).code;
  const tree = babel.parseSync(view, {
    parserOpts: { plugins: ["jsx"] },
    configFile: false,
    babelrc: false,
  });
  const tags = [];
  babel.traverse(tree, {
    JSXOpeningElement(path) {
      tags.push(path.node.name.property.name);
    },
  });
  assert.deepEqual(tags, ["default", "Title"]);
  assert.throws(
    () => compile('import {n} from "data";n=1;', [plugin]),
    /Cannot assign/,
  );
  assert.throws(
    () => compile("export const __esModule=1", [plugin]),
    /__esModule/,
  );

  const dynamicFlag = () => ({
    pre(file) {
      file.set("@babel/plugin-proposal-dynamic-import", true);
    },
  });
  async function dynamic(m) {
    const src =
      'export const fetchView = (name) => import(name); export const fixed = () => import("fixed")';
    const { code } = compile(src, [dynamicFlag, m]);
    const events = [],
      api = {};
    Function(
      "exports",
      "require",
      code,
    )(api, (k) => {
      events.push(k);
      return { __esModule: true, value: 7 };
    });
    const pending = api.fetchView({
      toString() {
        events.push("string");
        return "page";
      },
    });
    assert.deepEqual(events, ["string"]);
    assert.equal((await pending).value, 7);
    const fixed = api.fixed();
    assert.deepEqual(events, ["string", "page"]);
    assert.equal((await fixed).value, 7);
    assert.deepEqual(events, ["string", "page", "fixed"]);
    const rejects = api.fetchView({
      toString() {
        throw new Error("invalid specifier");
      },
    });
    await assert.rejects(rejects, /invalid specifier/);
  }
  for (const m of [plugin, ...controls]) await dynamic(m);
  console.log(
    "TypeScript, JSX, reserved names, dynamic loads and rejection timing passed",
  );
};
