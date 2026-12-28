"use strict";
const assert = require("node:assert/strict");
const { candidate, caller, compile, babel } = require("./caller.cjs");
const t = babel.types;
const api = candidate("vbabel-helper-optimise-call-expression");
const controls = [
  require("@babel/helper-optimise-call-expression"),
  require("../babel-plugin-utils-conformance/node_modules/@babel/helper-optimise-call-expression"),
];
const id = t.identifier,
  arg = t.spreadElement;
const effect = (name) => t.callExpression(id(name), []);
let compared = 0;
for (const target of [
  id("fn"),
  effect("read"),
  t.memberExpression(id("obj"), id("method")),
  t.sequenceExpression([t.numericLiteral(0), id("fn")]),
])
  for (const receiver of [t.thisExpression(), id("obj"), effect("owner")])
    for (const args of [
      [],
      [id("a")],
      [arg(id("arguments"))],
      [arg(id("args"))],
      [id("a"), arg(id("arguments"))],
      [arg(id("arguments")), id("b")],
      [effect("value"), arg(effect("values"))],
      [arg(t.arrayExpression([t.numericLiteral(2)]))],
      [t.nullLiteral(), t.stringLiteral("ok")],
      Array.from({ length: 12 }, (_, i) => t.numericLiteral(i)),
    ])
      for (const optional of [false, true]) {
        const out = api.default(target, receiver, args, optional);
        for (const control of controls) {
          assert.deepEqual(
            out,
            control.default(target, receiver, args, optional),
          );
          compared++;
        }
      }
console.log(compared, "Babel call trees matched");
function generate(helper, optional, args) {
  const node = helper.default(effect("read"), effect("owner"), args, optional);
  return babel.transformFromAstSync(
    t.file(t.program([t.returnStatement(node)])),
    "",
    { babelrc: false, configFile: false },
  ).code;
}
function evaluate(helper, optional, missing, mode) {
  const args =
    mode === "forward"
      ? [arg(id("arguments"))]
      : mode === "spread"
        ? [arg(effect("values"))]
        : [effect("value"), t.numericLiteral(3)];
  const code = generate(helper, optional, args);
  const log = [];
  const obj = { sum: 10 };
  const receiver = function (...a) {
    log.push("call");
    return this.sum + a[0] + a[1];
  };
  const fn = Function(
    "read",
    "owner",
    "value",
    "values",
    "return function(){" + code + "}",
  )(
    () => {
      log.push("read");
      return missing ? null : receiver;
    },
    () => {
      log.push("owner");
      return obj;
    },
    () => {
      log.push("value");
      return 2;
    },
    () => {
      log.push("values");
      return new Set([2, 3]);
    },
  );
  const result = fn(2, 3);
  return [log, result];
}
for (const helper of [...controls, api])
  for (const mode of ["forward", "spread", "two"]) {
    for (const optional of [true, false]) {
      const [events, result] = evaluate(helper, optional, false, mode);
      assert.deepEqual(events, [
        "read",
        "owner",
        ...(mode === "forward" ? [] : [mode === "spread" ? "values" : "value"]),
        "call",
      ]);
      assert.equal(result, 15);
    }
    assert.deepEqual(evaluate(helper, true, true, mode), [["read"], undefined]);
    assert.throws(() => evaluate(helper, false, true, mode), TypeError);
  }

const counts = new Map();
const plugin = caller(api, (site, args) => {
  const key = site + (args[3] ? "?" : "");
  counts.set(key, (counts.get(key) || 0) + 1);
});
const control = require("@babel/plugin-transform-class-properties").default;
const executes = (p, source, loose) => {
  const { code, map } = compile(p, source, { loose });
  assert.ok(map.mappings);
  const box = {};
  Function("result", code)(box);
  return { code, mappings: map.mappings, box };
};
let transformed = 0;
for (const loose of [false, true]) {
  for (const [source, expected] of [
    [
      `class Item {
     factor=10;
     #multiply=function(a,b){return this.factor*a+b};
     run(){return this.#multiply(...arguments)}
   }
   result.out=new Item().run(3,2)`,
      32,
    ],
    [
      `let effects=0;
    class Item{
      #absent=null;
      run(){return this.#absent?.(effects++)}
    }
    result.out=[new Item().run(),effects]`,
      [undefined, 0],
    ],
    [
      `class Picker {
      #read=function(a){return this.id+a};
      id=7;
      static pick(get){return get().#read?.(5)}
    }
    let i=0; result.out=[Picker.pick(()=>{i++;return new Picker}),i]`,
      [12, 1],
    ],
    [
      `class Parent {static read(a,b){return this.n+a+b}}
   class Child extends Parent {
     static n=2;
     static value=super.read(4,5);
     static call=(...args)=>super.read(...args);
   }
   result.out=[Child.value,Child.call(10,3)]`,
      [11, 15],
    ],
    [
      `let n=0;class Parent {static get action(){n++;return null}}
   class Child extends Parent {static checked=super.action?.(++n)}
   result.out=[Child.checked,n]`,
      [undefined, 1],
    ],
    [
      `let events=[];
   class Parent {static echo(x){events.push(this.name);return x}}
   class Child extends Parent {static checked=super[(events.push("key"),"echo")]?.((events.push("arg"),8))}
   result.out=[Child.checked,events]`,
      [8, ["key", "arg", "Child"]],
    ],
  ]) {
    const before = executes(control, source, loose);
    const after = executes(plugin, source, loose);
    assert.deepEqual(after, before);
    assert.deepEqual(after.box.out, expected);
    transformed++;
  }
}
for (const label of ["field", "field?", "super", "super?"])
  assert.ok(counts.get(label), label);
console.log(
  transformed,
  "field and super transformations, source maps and executions matched",
  Object.fromEntries(counts),
);
