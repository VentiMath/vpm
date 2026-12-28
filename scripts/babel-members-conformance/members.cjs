"use strict";
const assert = require("node:assert/strict");
const { plugins, candidate, evaluate, compile } = require("./host.cjs");
const member = candidate("vbabel-helper-member-expression-to-functions");
const test = plugins(member),
  original = plugins();
let compared = 0;
function check(source) {
  const expected = evaluate(source);
  for (const loose of [false, true]) {
    const before = compile(original, source, loose);
    const after = compile(test, source, loose);
    assert(after.map.mappings.length);
    assert.deepEqual(evaluate(before.code), expected, "control " + source);
    assert.deepEqual(evaluate(after.code), expected, "candidate " + source);
    compared++;
  }
}
function box(body, init = "3") {
  return `const log=[];
 class Row{
 #x=${init};
 #f=function(a){log.push(this===row?"bound":"lost");return a+1};
 #none=null;
 #read(v){return this.#x+v}
 run(){
 const get=()=>{log.push("get");return this}, value=()=>{log.push("rhs");return 2}, empty=()=>{log.push("empty");return null};
 const result=(()=>{${body}})();
 return [result,this.#x,log];
 }}
 const row=new Row();out.value=row.run();`;
}
for (const operator of [
  "=",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "**=",
  "<<=",
  ">>=",
  ">>>=",
  "|=",
  "&=",
  "^=",
  "&&=",
  "||=",
  "??=",
])
  for (const start of ["0", "3", "null"])
    check(box("return get().#x " + operator + " value()", start));
for (const step of ["++", "--"])
  for (const start of ['"9"', "42n", "-0", "undefined"])
    for (const prefix of [true, false])
      check(
        box(
          "return " + (prefix ? step + "get().#x" : "get().#x" + step),
          start,
        ),
      );
for (const body of [
  "return get().#x",
  "return get().#read(4)",
  "return get().#read?.(4)",
  "return get().#f(value())",
  "return get().#f?.(...[value()])",
  "return get().#none?.(value())",
  "return empty()?.#read(value())",
  "return get()?.#read(value())",
  "return empty()?.#x.toString()",
  "return get()?.#x.toString()",
  "return get()?.#none?.(value()).toString()",
  "return (get()?.#read)(value())",
  "return get().#x + get().#x",
  "return delete empty()?.#x.extra",
  "return [get().#x,get().#x=value()]",
  "return get().#x+=get().#x++",
  "return get().#x++ + ++get().#x",
  "({a:this.#x}={a:7});return this.#x",
  "[this.#x=12]=[];return this.#x",
  "for(this.#x of [1,2,3]) log.push(this.#x);return this.#x",
  "for(this.#x in {a:1,b:2}) log.push(this.#x);return this.#x",
  "return { x: get().#x }",
  "const fn=()=>get().#x;return fn()",
  "return class {static x=row.#x}.x",
  "class Other{#x=123;read(){return this.#x}}return new Other().read()",
  "return (new class{read(){return row.#x}}).read()",
  "return this.#f`part`",
])
  check(box(body));
for (const item of [
  "null",
  "{pick:null}",
  "{ pick(){ log.push(this===item); return row } }",
]) {
  const source = box(`const item=${item};return item?.pick?.().#x`);
  for (const loose of [false, true]) {
    assert.throws(
      () => compile(original, source, loose),
      /left of AssignmentExpression/,
    );
    assert.deepEqual(
      evaluate(compile(test, source, loose).code),
      evaluate(source),
    );
  }
}
console.log(
  compared,
  "class transformations matched Babel and native execution",
);
const tag = box("return get().#f`part`");
assert.deepEqual(evaluate(compile(original, tag, true).code)[2], [
  "get",
  "get",
  "bound",
]);
for (const loose of [false, true])
  assert.deepEqual(evaluate(compile(test, tag, loose).code), evaluate(tag));
console.log(
  "Optional method chains and single-evaluation tags match native JavaScript",
);
