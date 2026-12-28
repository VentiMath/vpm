"use strict";
const assert = require("node:assert/strict");
const { control, candidate, compile } = require("./fixture.cjs");
const { build, execute, matrix, source } = require("./observe.cjs");
const plugin = candidate("vbabel-plugin-transform-optional-chaining").default;
const ref = control("optional-chaining").default;
const fixtures = [
  "return input?.missing?.message",
  "return input?.toString()?.length",
  "return input?.[log.push('key')]?.(log.push('arg'))",
  "return (input?.a).b",
  "return (input?.a)?.b",
  "const row=input==null?null:{v:{id:input}};return row?.v.id",
  "const rows=input&&[{id:input}];return rows?.[0]?.id",
  "const fn=input&&((...args)=>args);return fn?.(...[1,input],log.push(3))",
  "const state=input==null?null:{n:input,get(){return this.n}};return state?.get?.()",
  "const obj={n:input,m(x){return this.n+x}};return obj[log.push('name')&&'m']?.(log.push('arg'))",
  "const o=input&&{k:3,m(){return this.k}};return (o?.m)()",
  "const o=input&&{k:3,m(){return this.k}};return (o?.m)?.()",
  "const o=input==null?null:{v:input};return [delete o?.[log.push('del')&&'v'],o]",
  "const get=()=>{log.push('root');return input&&{nested:{get k(){log.push(1);return {id:input}}}}};return get()?.nested.k?.id",
  "const get=()=>{log.push('get');return {id:input,get m(){log.push('method');return function(){return this.id}}}};return get().m?.()",
  "let x={id:input,get m(){x={};return function(){return this.id}}};return x.m?.()",
  "const o=input&&{f(){return {n:input}}};return o?.f?.()?.n",
  "const o={nested:{f(){return this===o.nested}}};return (o?.nested.f)()",
  "const o=input&&{n:input}; if(o?.n)log.push(1);return !o?.n",
  "const localName=1;return eval?.('typeof localName')",
  "function f(x=(()=>input)()?.value){return x}return f()",
  "class A{m(){return this.n}}class B extends A{n=input;f(){return super.m?.()}}return new B().f()",
  "class C{#k=input;v=this?.#k;read(o){return o?.#k}}const c=new C();return [c.v,c.read(c),c.read(null)]",
  "function* steps(){return input?.[yield 'field']}const it=steps();return [it.next(),it.next('value')]",
  "const obj={tag(x){return this===obj}};return obj.tag?.('x')",
  [
    "const o=input&&{n:input};return o?.n",
    "const o=input&&{n:input};return (o as Row)?.n",
  ],
  [
    "const f=input&&{t(){return this===f}};return f?.t?.()",
    "const f=input&&{t(){return this===f}};return (f?.t as Fn)?.()",
  ],
  [
    "return input?.toString()?.length",
    "return (input satisfies Item)?.toString()!.length",
  ],
  [
    "const x=input&&{items:[1]};return x?.items[0]",
    "const x=input&&{items:[1]};return x?.items![0]",
  ],
];
const n = matrix(plugin, ref, fixtures, [
  {},
  { loose: true, assumptions: { pureGetters: false } },
  { assumptions: { noDocumentAll: true } },
  { loose: true, assumptions: { noDocumentAll: false, pureGetters: false } },
]);
const gaps = [
  "const o={m(){return this===o}};o.m.call=()=>false;return o.m?.()",
  "const o={m(){return this===o}};o.m.bind=()=>()=>false;return (o?.m)()",
  "const o={m(){return this===o}};return (o?.m)\u0060value\u0060",
  "return ({m:null}?.m)(log.push('arg'))",
];
for (const body of gaps) {
  const text = source(body);
  const expected = execute(text);
  assert.notDeepEqual(execute(build(text, [ref])), expected, body);
  assert.deepEqual(execute(build(text, [plugin])), expected, body);
}
for (const body of [
  "const Reflect={apply(){return 99}};const o={m(){return this===o}};return o.m?.()",
  "const state={f:input};return (state?.f)(log.push('side effect'))",
  "const f=input&&{n:input,m(){return this.n}};return (f?.m)?.()",
  "const o={n:input,get m(){log.push('read');return function(){return this.n}}};return o.m?.()",
  "const o=input&&{n:input};return delete (o?.n)",
]) {
  const text = source(body);
  for (const parens of [true, false])
    assert.deepEqual(
      execute(build(text, [[plugin, { loose: true }]], { parens })),
      execute(text),
      body,
    );
}
assert.match(compile("var x=o?.id", [[plugin, { loose: true }]]), /== null/);
assert.match(
  compile("var x=o?.id", [[plugin, { loose: true }]], {
    assumptions: { noDocumentAll: false },
  }),
  /=== null/,
);
console.log(
  n,
  "optional-chain comparisons, four native regressions and grouped calls checked",
);
