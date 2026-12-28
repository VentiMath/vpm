"use strict";
const assert = require("node:assert/strict");
const {
  stack,
  compile,
  evaluate,
  babel,
  candidate,
  upstream,
} = require("./features-host.cjs");
const { compare, differences } = require("./class-cases.cjs");
const plugin = candidate("vbabel-plugin-transform-class-properties").default;
const subject = stack(
  candidate("vbabel-helper-create-class-features-plugin"),
  plugin,
);
const original = stack(upstream).plugins[0];
console.log(
  compare(subject),
  "comparisons with the VPM properties plugin and shared helper",
);
differences(subject);
console.log(
  compare(stack(upstream, plugin)),
  "comparisons with the unmodified private methods and TypeScript plugins",
);

function flags(entry) {
  const p = babel.loadOptions({
    configFile: false,
    babelrc: false,
    plugins: [entry],
  }).plugins[0];
  const parser = { plugins: ["classProperties"] };
  p.manipulateOptions({}, parser);
  return parser.plugins;
}
assert.deepEqual(flags(original), [
  "classProperties",
  "classProperties",
  "classPrivateProperties",
]);
assert.deepEqual(flags(plugin), ["classProperties", "classPrivateProperties"]);
for (const loose of [true, false]) {
  for (const source of [
    "class A { #value=1; next(){return this.#value++} } const a=new A();out.value=[a.next(),a.next()]",
    "class A { static #n=8;static read=()=>this.#n;value=A.read() }out.value=new A().value",
    "class B{set value(v){this.seen=v}}class C extends B{value=8}const c=new C;out.value=[Object.hasOwn(c,'value'),c.seen]",
    "class Base {answer(){return 42}}class View extends Base {value=super.answer()}out.value=new View().value",
  ]) {
    const actual = compile([plugin], source, loose);
    const control = compile([original], source, loose);
    assert.deepEqual(evaluate(actual.code), evaluate(control.code));
    assert.ok(actual.map.mappings);
  }
}
assert.throws(
  () => compile([plugin], "class Example {field=1; #method(){} }"),
  /private methods/i,
);
assert.throws(
  () => compile([plugin], "class Test{field=1;static {this.value=1}}"),
  /static class blocks/i,
);
console.log(
  "Parser flags, eight standalone class transforms and two unsupported features checked",
);
