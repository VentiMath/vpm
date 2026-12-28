"use strict";
const assert = require("node:assert/strict");
const {
  stack,
  compile,
  evaluate,
  candidate,
  upstream,
} = require("./features-host.cjs");
const original = stack(upstream);
const method = candidate("vbabel-plugin-transform-private-methods").default;
const ours = stack(candidate("vbabel-helper-create-class-features-plugin"));
ours.plugins[1] = method;
const cases = require("./class-cases.cjs");
console.log(
  cases.compare(ours),
  "class comparisons with the VPM private methods plugin",
);
cases.differences(ours);
let count = 0;
function run(plugins, source, loose) {
  const result = compile(plugins, source, loose, { sourceType: "script" });
  assert.ok(result.map.mappings);
  return evaluate(result.code);
}
for (const loose of [true, false]) {
  for (const source of [
    "class C{#f(x){return x+1}run(){return this.#f(3)}}out.value=new C().run()",
    "class C{static #f(){return this===C}static get(){return C.#f()}}out.value=C.get()",
    "class C{#f(){return 1} call(o){return o?.#f?.()}}const c=new C;out.value=[c.call(c),c.call(null)]",
    "class C{#f(){} get(o){return #f in o}}const c=new C;out.value=[c.get(c),c.get({})]",
    "class C{#f(){} call(o){try{return o.#f()}catch(e){return e.name}}}out.value=new C().call({})",
    "class C{static #f(){}static read(){return #f in this}}class D extends C{}out.value=[C.read(),D.read()]",
    "class C{#m(){return 3} run(){return new class{#m(){return 5}go(){return this.#m()}}().go()+this.#m()}}out.value=new C().run()",
    "class A{n(){return 3}} class B extends A{#read(){return super.n()}run(){return this.#read()}}out.value=new B().run()",
    "class C{#m(n){return n?this.#m(n-1)+n:0}value(){return this.#m(4)}}out.value=new C().value()",
    "class C{async #a(){} *#b(){yield 1} run(){return [this.#a.constructor.name,[...this.#b()]]}}out.value=new C().run()",
    "class C{#m(){} get(){return this.#m}}out.value=new C().get()===new C().get()",
    "const create=()=>class {#m(){} get(){return this.#m}}; const C=create(),D=create();out.value=new C().get()===new D().get()",
  ]) {
    const expected = evaluate(source);
    for (const plugins of [[method], [original.plugins[1]]])
      assert.deepEqual(run(plugins, source, loose), expected, source);
    count++;
  }
  const captured =
    "class C{#test(x=1){return this} get(){return this.#test}}const f=new C().get();let construct=true;try{new f()}catch{construct=false}out.value=[f.name,f()===undefined,construct]";
  assert.deepEqual(run([method], captured, loose), ["#test", true, false]);
  assert.deepEqual(evaluate(captured), ["#test", true, false]);
  const detached = run([original.plugins[1]], captured, loose);
  assert.notEqual(detached[0], "#test");
  assert.deepEqual(detached.slice(1), [false, true]);
  const writes =
    "const calls=[];class C{#f(){} run(o){try{(calls.push('receiver'),o).#f=calls.push('value')}catch(e){calls.push(e.name)}}}new C().run({});out.value=calls";
  assert.deepEqual(run([method], writes, loose), evaluate(writes));
  assert.deepEqual(
    run([original.plugins[1]], writes, loose),
    loose ? ["receiver", "TypeError"] : evaluate(writes),
  );
  for (const plugins of [ours.plugins, ours.plugins.slice().reverse()]) {
    const source =
      "class C{total=this.#m();#m(){return 3}static x=C.#n();static #n(){return 5}}out.value=[new C().total,C.x]";
    assert.deepEqual(run(plugins, source, loose), [3, 5]);
  }
}
assert.throws(
  () => compile([method], "class A{get #x(){return 2}}"),
  /private accessors/i,
);
console.log(
  count,
  "standalone comparisons plus detached methods, write order, field order and accessor diagnostics passed",
);
