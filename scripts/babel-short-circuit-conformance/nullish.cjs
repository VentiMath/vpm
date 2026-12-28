"use strict";
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { candidate, control, compile } = require("./fixture.cjs");
const { build, execute, matrix, source } = require("./observe.cjs");
const plugin = candidate(
  "vbabel-plugin-transform-nullish-coalescing-operator",
).default;
const ref = control("nullish-coalescing-operator").default;
const optional = candidate("vbabel-plugin-transform-optional-chaining").default;
const refOptional = control("optional-chaining").default;
const single = [
  "return input ?? log.push('fallback')",
  "return this ?? input",
  "return Object.is(-0 ?? input,-0)",
  "return Number.isNaN(NaN ?? 1)",
  "return 0n ?? 1n",
  "const row={get id(){log.push('read');return input}};return row.id ?? log.push('write')",
  "const obj={k:input};return obj[log.push('index')&&'k'] ?? log.push('fallback')",
  "const read=()=>{log.push('source');return input};return read() ?? read() ?? 0",
  "const read=x=>{log.push(x);return x};return read(input) ?? read(null) ?? read(undefined) ?? read('late')",
  "const a={get id(){log.push(1);return null}};return a.id ?? (a.id ?? (input ?? 4))",
  "return (input || 0) ?? log.push(1)",
  "return (input ?? false) && log.push(2)",
  "return input ?? (log.push(3), input===undefined?null:input)",
  "const o={f(){return this===o}};return (input ?? o.f)()",
  "return input ?? (()=>{throw new RangeError()})()",
  "let n=0; const f=(x=({id:input}).id ?? ++n)=>x;return [f(),f(),n]",
  "class C{value=({k:input}).k ?? log.push('field')}return new C().value",
  "class A { get n(){log.push('n');return input} } class B extends A{read(){return super.n ?? 2}} return new B().read()",
  "function* f(){return (yield 1) ?? (yield 2)}const g=f();return [g.next(),g.next(input),g.next(3)]",
  "const fallback=()=>99;const {n=input ?? fallback()}={};return n",
  [
    "const x=input;return x ?? 42",
    "const x:unknown=input;return (x as number) ?? 42",
  ],
  ["return input ?? 0", "return input! ?? 0"],
  ["return input ?? 0", "return (input satisfies unknown) ?? 0"],
];
const n = matrix(plugin, ref, single, [
  {},
  { loose: true },
  { loose: true, assumptions: { noDocumentAll: false } },
  { assumptions: { noDocumentAll: true, pureGetters: true } },
]);

// Isolate accessor-backed global names. The control treats Map as if it
// were a lexical constant, but the host is allowed to expose a getter.
function observe(code) {
  let count = 0;
  const value = runInNewContext(code, {
    get Map() {
      return ++count;
    },
  });
  return [value, count];
}
const globalRead = "Map ?? 0";
assert.deepEqual(observe(globalRead), [1, 1]);
assert.deepEqual(observe(compile(globalRead, [ref])), [3, 3]);
for (const loose of [true, false]) {
  assert.deepEqual(observe(compile(globalRead, [[plugin, { loose }]])), [1, 1]);
}
const combined = [
  "const row=input==null?null:{n:input};return row?.n ?? log.push('default')",
  "const row={get team(){log.push('team');return input&&{name:input}}};return row.team?.name ?? 0",
  "const a=input==null?null:[input];return a?.[0] ?? 'empty'",
  "const o={n:input,f(){return this.n}};return o?.f?.() ?? false",
  "const state=input&&{read(){log.push('read');return input}};return state?.read?.() ?? input ?? 3",
  "const fallback=()=>{log.push('fallback');return input};return (input ?? fallback())?.toString()",
  "const get=()=>{log.push('getter');return {value:input}};return get()?.value ?? get()?.missing ?? 7",
  "function f(row,x=row?.label ?? 'none'){return x}return f(input&&{label:input})",
  "const o={value:input};return o?.[input ?? 'value'] ?? 'fallback'",
  "const o=input&&{key:input};return (o?.key ?? input) ?? 42",
  "const fn=(x)=>x?.name ?? input;return fn(input&&{name:input})",
];
let joined = 0;
for (const body of combined) {
  const code = source(body),
    native = execute(code);
  for (const plugins of [
    [plugin, optional],
    [optional, plugin],
    [refOptional, ref],
    [ref, refOptional],
  ]) {
    const out = build(code, plugins);
    assert.deepEqual(execute(out), native, out);
  }
  joined += native.length;
}
const sequence = compile(
  "function f(o){return o.n ?? o.label ?? o.value ?? 0}",
  [plugin],
);
assert.equal((sequence.match(/var /g) || []).length, 1);
assert(!sequence.split(";")[0].includes(","));
assert.match(compile("var x=o.id??0", [[plugin, { loose: true }]]), /!= null/);
assert.match(
  compile("var x=o.id??0", [[plugin, { loose: true }]], {
    assumptions: { noDocumentAll: false },
  }),
  /!== null/,
);
assert.match(compile("let n; n ??= 1", [plugin]), /\?\?=/);
console.log(
  n,
  "nullish comparisons,",
  joined,
  "joint comparisons in both orders, isolated global reads checked",
);
