"use strict";
const assert = require("node:assert/strict");
const { candidate, plugins, babel, compile, evaluate } = require("./host.cjs");
const api = candidate("vbabel-helper-replace-supers");
const original = require("@babel/helper-replace-supers");
const members = candidate("vbabel-helper-member-expression-to-functions");
const reference = plugins(),
  combined = plugins(members, api);
let runs = 0,
  methods = 0;
function check(source, modes = [false, true]) {
  const expected = evaluate(source);
  for (const loose of modes) {
    for (const p of [reference, combined]) {
      const result = compile(p, source, loose);
      assert(result.map.mappings.length);
      assert.deepEqual(evaluate(result.code), expected, source);
    }
    runs++;
  }
}
for (const expr of [
  "super.n",
  "super['n']",
  "super[key()]",
  "super.add(1,2)",
  "super.add?.(1,2)",
  "super.add(...[1,2])",
  "super.absent?.(mark())",
  "super.absent?.(mark()).v",
  "(()=>super.add(1,2))()",
  "((Child)=>super.add(1,Child))(2)",
  "({read:()=>super.n}).read()",
  "super.n+super.n",
  "super[key()]++",
  "++super[key()]",
  "super[key()] += mark()",
  "super[key()] ||= mark()",
  "super[key()] &&= mark()",
  "super[key()] ??= mark()",
  "super.n = mark()",
]) {
  check(`let log=[]; function mark(){log.push("rhs");return 4}function key(){log.push("key");return "n"}
 class Base { static n=2; static add(a,b){log.push(this.name);return this.scale+a+b} }
 class Child extends Base { static scale=5; static value=${expr} }
 out.value=[Child.value,Child.n,Base.n,log]`);
}
for (const expr of [
  "super.add(1,2)",
  "super.add?.(1,2)",
  "super.add(...arguments)",
  "super.missing?.(this.bad())",
  "(()=>super.add(1,2))()",
  "((Child)=>super.add(1,Child))(2)",
  "super['add'](...new Set([1,2]))",
]) {
  check(`class Base {add(a,b){return this.scale+a+b}}
 class Child extends Base {scale=8; #calc(){return ${expr}} read(){return this.#calc(1,2)}}
 out.value=new Child().read()`);
}
for (const expr of [
  "super.n",
  "super.n++",
  "++super.n",
  "super.n+=3",
  "super.n??=9",
  "super[key()]&&=6",
  "super[key()]--",
]) {
  check(
    `const log=[];function key(){log.push("key");return "n"}
 class Base {get n(){log.push("read");return this.count}set n(n){log.push("set");this.count=n}}
 class Child extends Base {count=2; #calc(){return ${expr}} run(){return [this.#calc(),this.count,log]}}
 out.value=new Child().run()`,
    [false],
  );
}
check(`class Base{static key(){return "name"}static value(){return this.id}}
class C extends Base{static id=6;static field=({[super.key()](){return 3},run(){return super.toString()}, val:()=>super.value()})}
out.value=[C.field.name(),C.field.run(),C.field.val()]`);
check(`class Base{static key(){return "get"}} class Other{read(){return "other"}}
class C extends Base{static field=class extends Other{[super.key()](){return super.read()}}}
out.value=new C.field().get()`);
check(`class Base {static x=4} class Other{}
class C extends Base{static field=class Nested extends Other {static x=5;static other=super.name; read(){return super.toString()}}}
out.value=[C.field.other,new C.field().read()]`);

// Exercise the public method-path API independently of class properties.
function direct(impl, source, constantSuper) {
  const transform = () => ({
    visitor: {
      "ClassMethod|ObjectMethod"(path, state) {
        if (path.node.key.name !== "target" && path.node.kind !== "constructor")
          return;
        const t = babel.types;
        new impl.default({
          methodPath: path,
          file: state.file,
          constantSuper,
          objectRef: t.identifier("C"),
          superRef: t.identifier("B"),
          refToPreserve: t.identifier("C"),
        }).replace();
      },
    },
  });
  return babel.transformSync(source, {
    plugins: [transform],
    babelrc: false,
    configFile: false,
  }).code;
}
for (const constant of [false, true]) {
  for (const source of [
    "class B {run(){return this.n}} class C extends B {constructor(n){super();this.n=n}target(){return super.run()}}out.value=new C(4).target()",
    "class B {static f(x){return x+this.n}}class C extends B { static target(C){return super.f(C)}} C.n=3;out.value=C.target(2)",
    "class B {x(){return 7}}class C extends B {target(){return {outer:()=>super.x(),inner(){return super.toString()}}}}const pair=new C().target();out.value=[pair.outer(),pair.inner()]",
    "class B{f(x){return x+this.n}}class C extends B {target(){return super.f(...arguments)}}const c=new C();c.n=1;out.value=c.target(3)",
    'let calls=0;class B{} class C extends B{target(){return delete super[(calls++,"item")]}} try{new C().target()}catch(error){out.value=[calls,error.name]}',
  ]) {
    const base = evaluate(source);
    for (const impl of [original, api])
      assert.deepEqual(evaluate(direct(impl, source, constant)), base, source);
    methods++;
  }
}
const object =
  "const B={get n(){return this.count}};const C={__proto__:B,count:6,target(){return super.n}};out.value=C.target()";
assert.equal(evaluate(direct(api, object, false)), 6);
const invalid = "class B{} class C extends B{target(){[super.x]=[1]}}";
assert.throws(() => direct(api, invalid, false), /Destructuring/);
const tag =
  "class Base{static tag(){return this?.name}} class Child extends Base{static value=super.tag`hello`}out.value=Child.value";
assert.equal(evaluate(tag), "Child");
for (const loose of [true, false]) {
  assert.equal(
    evaluate(compile(reference, tag, loose).code),
    loose ? "Base" : undefined,
  );
  assert.equal(evaluate(compile(combined, tag, loose).code), "Child");
}
console.log(
  runs,
  "super class cases and",
  methods,
  "direct method cases matched; tag receiver, object getters and unsupported writes checked",
);
const implicit =
  "class C {static nameOfBase=super.name; #str(){return super.toString()} read(){return this.#str()}}out.value=[C.nameOfBase,new C().read()]";
assert.throws(
  () => compile(reference, implicit, true),
  /right of AssignmentExpression/,
);
for (const loose of [false, true])
  assert.deepEqual(
    evaluate(compile(combined, implicit, loose).code),
    evaluate(implicit),
  );
console.log("Both implicit class bases matched native JavaScript");
