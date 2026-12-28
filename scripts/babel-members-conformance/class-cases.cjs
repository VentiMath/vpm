"use strict";
const assert = require("node:assert/strict");
const {
  compile,
  typed,
  stack,
  upstream,
  evaluate,
} = require("./features-host.cjs");
const original = stack(upstream);
function compare(actual) {
  let cases = 0;
  function js(source, modes = [false, true], extra = {}) {
    const native = evaluate(source);
    for (const loose of modes) {
      const expected = compile(original.plugins, source, loose, extra);
      const result = compile(actual.plugins, source, loose, extra);
      assert(result.map.mappings.length);
      assert.deepEqual(evaluate(expected.code), native, "control: " + source);
      assert.deepEqual(evaluate(result.code), native, "VPM: " + source);
      cases++;
    }
  }
  function ts(source, value, modes = [false, true]) {
    for (const loose of modes) {
      const before = typed(original, source, loose);
      const after = typed(actual, source, loose);
      assert.deepEqual(evaluate(before.code), value);
      assert.deepEqual(evaluate(after.code), value);
      assert.equal(after.code, before.code);
      assert.equal(after.map.mappings, before.map.mappings);
      cases++;
    }
  }
  for (const expr of [
    "null",
    "2",
    "false",
    "[1,2]",
    "{ok:true}",
    "new Map([[1,2]])",
    '"ready"',
    "1+2",
    "new Set([3])",
  ]) {
    ts(
      `class Box {/** Stored state */ value:unknown=${expr};read=()=>this.value;constructor(public index:number){}}
    const box=new Box(7);out.value=[box.read(),box.index]`,
      [evaluate("out.value=" + expr), 7],
    );
  }
  ts(
    "class Item{declare skip:number; missing!:number;constructor(private readonly n:number){} get(){return [Object.keys(this),this.n]}}out.value=new Item(4).get()",
    [["missing", "n"], 4],
  );
  ts(
    "class Box{static scale:number=3; total=Box.scale; constructor(public n:number){this.total+=this.n}}out.value=new Box(5).total",
    8,
  );
  ts(
    "class Base{constructor(public n:number){}} class Panel extends Base { seen=this.n; constructor(public mode:boolean){if(mode) super(4);else super(9)}} out.value=[new Panel(false).seen,new Panel(true).mode]",
    [9, true],
  );
  ts(
    'class Base{} class A extends Base{/** label */ text="a";constructor(public mark:string){super();this.text+=mark}} out.value=new A("!").text',
    "a!",
  );
  ts(
    'const label="outer";class P { value=label;constructor(public label:string){} }const p=new P("inner");out.value=[p.value,p.label]',
    ["outer", "inner"],
  );
  for (const source of [
    "class B{constructor(x){this.x=x}}class C extends B{y=this.x+1}out.value=new C(8).y",
    "const n=12;class C{a=n;f=()=>n;constructor(n){this.b=n}}const c=new C(4);out.value=[c.a,c.b,c.f()]",
    "class C{items=[]; self=()=>this} const a=new C(),b=new C();a.items.push(2);out.value=[b.items.length,a.self()===a]",
    'const events=[];class C{static a=events.push("a");b=events.push("b");static c=events.push("c");constructor(){events.push("ctor")}} new C();out.value=events',
    'class C{ static name="view";static length=3 }out.value=[C.name,C.length]',
    "class C{static n=4;static f=()=>this.n;static g=()=>C.n}const A=C;C=null;out.value=[A.f(),A.g()]",
    "const C=class {x=2;static check=()=>new this().x};out.value=C.check()",
    "const make=()=>class {#n=4; get(o){return o.#n}};const A=make(),B=make();const a=new A;try{a.get(new B)}catch(e){out.value=[a.get(a),e.name]}",
    'const log=[];function k(key){log.push(key);return key}class A{[k("x")]=log.push("first");[k("m")](){}[k("y")]=log.push("second")} new A;new A;out.value=log',
    "class C{#n=4;has(o){return #n in o}}const c=new C;out.value=[c.has(c),c.has({})]",
    "class C{a=this.#f();#f(){return 3}}out.value=new C().a",
    "class B{constructor(n){this.n=n}}class C extends B{x=4;constructor(n){const init=()=>super(n);init()}}out.value=new C(2).x",
    "class A{}class C extends A{v=2;constructor(){return super()}}out.value=new C().v",
  ])
    js(source);
  js(
    'const hits=[];class Base {set x(v){hits.push(v)}}class C extends Base {x=4}const c=new C;out.value=[hits,Object.getOwnPropertyDescriptor(c,"x")]',
    [false],
  );
  js("class C{field=7}out.value=new C().field", [false], {
    assumptions: { setPublicClassFields: true },
  });
  const jsx = 'class Box { title="hello";render=()=> <div>{this.title}</div> }';
  for (const loose of [false, true]) {
    const before = typed(original, jsx, loose, "x.tsx"),
      after = typed(actual, jsx, loose, "x.tsx");
    assert.equal(after.code, before.code);
    assert.equal(after.map.mappings, before.map.mappings);
    cases++;
  }
  return cases;
}
module.exports = { compare };

function differences(actual) {
  const bindings =
    "const args=5;class B{}class C extends B {x=function(){return args}}out.value=new C(6).x()";
  const setter =
    "let calls=0;const k='field';class A{set field(v){calls+=v}}class C extends A{[k]=3}new C;out.value=calls";
  for (const item of [original, actual]) {
    for (const loose of [true, false]) {
      assert.equal(evaluate(compile(item.plugins, bindings, loose).code), 5);
      assert.equal(
        evaluate(compile(item.plugins, setter, loose).code),
        loose ? 3 : 0,
      );
    }
  }
  const checks = [
    [
      "const k='__proto__'; class C{[k]=10} const c=new C;out.value=Object.hasOwn(c,k)&&c[k]",
      10,
      false,
      [true],
    ],
    [
      "const n=1; class B{} class C extends B{x=n;constructor(){if(true){const n=2;super()}}}out.value=new C().x",
      1,
      2,
      [false, true],
    ],
    [
      "let n=0; const key={toString(){n++;return 'value'}};class Panel{[key]=3}new Panel();new Panel();out.value=n",
      1,
      2,
      [false, true],
    ],
    [
      "class Panel{value=new.target}out.value=new Panel().value===undefined",
      true,
      false,
      [false, true],
    ],
    [
      "class Panel{__proto__=7}const p=new Panel();out.value=Object.hasOwn(p,'__proto__') && p.__proto__===7",
      true,
      false,
      [true],
    ],
  ];
  for (const [source, native, baseline, modes] of checks) {
    assert.deepEqual(evaluate(source), native);
    for (const loose of modes) {
      assert.deepEqual(
        evaluate(compile(original.plugins, source, loose).code),
        baseline,
      );
      assert.deepEqual(
        evaluate(compile(actual.plugins, source, loose).code),
        native,
      );
    }
  }
}
module.exports.differences = differences;
