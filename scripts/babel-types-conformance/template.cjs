"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs");
const { host, secondary } = require("./template-host.cjs"),
  { folder } = require("./isolated.cjs");
const t = require("@babel/types"),
  id = t.identifier,
  lit = t.stringLiteral,
  stmt = (name) => t.expressionStatement(t.callExpression(id(name), []));
const cases = [
  (a) => a("const NAME = VALUE;")({ NAME: "x", VALUE: lit("Hi") }),
  (a) =>
    a.statement("const %%key%% = %%value%%;")({ key: "x", value: lit("Hi") }),
  (a) => a.expression("CALL(ARGS)")({ CALL: "fn", ARGS: [id("a"), lit("b")] }),
  (a) => a.expression("CALL(ARGS)")({ CALL: "fn", ARGS: null }),
  (a) => a.expression("$$0.foo")({ $$0: id("prefix") }),
  (a) => a.expression("[$0,$1]")([id("x"), id("y")]),
  (a) =>
    a("function fn(PARAMS){BODY;}")({
      PARAMS: [id("a"), id("b")],
      BODY: [stmt("x"), stmt("y")],
    }),
  (a) =>
    a("function fn(%%params%%) %%block%%")({
      params: null,
      block: [stmt("x")],
    }),
  (a) =>
    a.statement("import %%spec%% from %%src%%")({
      spec: "tools",
      src: "./tools.js",
    }),
  (a) =>
    a.statements("A; keep(); B;")({ A: null, B: [stmt("end"), stmt("after")] }),
  (a) => a("if(ok) %%body%%")({ body: [stmt("f"), stmt("g")] }),
  (a) => a("if(ok) %%body%%")({ body: null }),
  (a) => a("const o={X};")({ X: id("input") }),
  (a) => a('const line="NAME";')({ NAME: "O'Neil" }),
  (a) => a.expression("%%x%% + %%x%%")({ x: id("count") }),
  (a) => a.expression("A + %%x%%")({ x: id("n") }),
  (a) =>
    a.expression("foo(X,Y,Z)")({ X: [id("a"), id("b")], Y: [], Z: [id("z")] }),
  (a) => a.statement("let key=X;")({ X: null }),
  (a) => a.statements(""),
  (a) => a(""),
  (a) => a("one();two();")(),
  (a) => a.program.ast('"use client"; export default 1;'),
  (a) => a.statements.ast('"use strict"; console.log(42)'),
  (a) => a.statement.ast("return super.x;"),
  (a) => a.statement.ast("const x = new.target;"),
  (a) => a.ast("export { name };"),
  (a) => a.ast("/* before */ doWork(); // after", { preserveComments: true }),
  (a) => a.ast("function foo(){return A}"),
  (a) => a.expression.ast("({ upper: ABC, flag: false })"),
  (a) =>
    a.expression("obj.arg", {
      placeholderPattern: false,
      placeholderWhitelist: new Set(["arg"]),
    })({ arg: "key" }),
  (a) =>
    a.expression("a + B", { placeholderPattern: /^a$/ })({ a: id("local") }),
  (a) => a.expression("a + B", { syntacticPlaceholders: true })(),
  (a) =>
    a.expression({ plugins: ["typescript"] })("name as TYPE")({
      TYPE: id("Label"),
    }),
  (a) =>
    a.expression({ plugins: ["jsx"] })("<Button title={VALUE} />")({
      VALUE: lit("Save"),
    }),
  (a) => a.statement`let ${id("v")} = VALUE`({ VALUE: lit("ok") }),
  (a) => a.statement.ast`let ${id("v")} = UPPER`,
  (a) => a.expression.ast`fn(${[id("left"), id("right")]})`,
  (a) => a.program.ast`${stmt("enter")}; ${stmt("exit")}`,
  (a) => a.expression.ast`${id("obj")}[${lit("title")}]`,
  (a) => a.expression.ast`a + ${"b"}`,
  (a) => a.smart`if (test) { ${[stmt("fn"), stmt("fn")]} }`(),
  (a) =>
    a.program("import lib from 'LIB'; const v = lib;")({ LIB: lit("tools") }),
  (a) => a.program("const inputs=[1,2,3]; export default inputs;")(),
  (a) => a.expression("f(ARG)")(),
  (a) => a("const k=VALUE;")(),
  (a) => a("FLAG;")(),
];
const bad = [
  (a) => a.program.ast`${stmt("enter")} ${stmt("exit")}`,
  (a) => a.expression.ast("one; two;"),
  (a) => a.statement.ast(""),
  (a) => a.statement("one();two()")(),
  (a) => a.expression("%%x%%", { syntacticPlaceholders: false })({ x: "a" }),
  (a) => a.expression("%%x%%", { placeholderPattern: /^X$/ })({ x: "a" }),
  (a) => a.statement("const x=Y;")({}),
  (a) => a.statement("const x=Y;")({ Y: id("a"), Z: id("b") }),
  (a) => a.expression("a + Y")({ Y: [id("v")] }),
  (a) => a("import X from 'SRC'")({ X: id("x"), SRC: id("bad") }),
  (a) => a("const =")(),
  (a) => a.expression("a")({ x: null }),
  (a) => a.expression("%%arg%% + 2")({ arg: null }),
];
function probe(fn, api) {
  const value = fn(api);
  return JSON.stringify(typeof value === "function" ? value() : value);
}
function caller(req) {
  const core = req("@babel/core"),
    generator = req("@babel/generator").default,
    h = req("@babel/helpers");
  const helpers = h.list.map((name) => [
    name,
    h.get(name).nodes.map((n) => generator(n).code),
  ]);
  const bundles = ["var", "global", "umd", "module"].map((mode) =>
    core.buildExternalHelpers(["extends", "typeof", "asyncToGenerator"], mode),
  );
  const injection = core.transformSync(
    "export function Render() {return <Panel/>}",
    {
      filename: "fixture.tsx",
      configFile: false,
      babelrc: false,
      parserOpts: { plugins: ["typescript", "jsx"] },
      plugins: [
        req("react-refresh/babel"),
        ({ template }) => ({
          visitor: {
            Program(p) {
              p.unshiftContainer(
                "body",
                template.statement("const TITLE = NAME;")({
                  TITLE: "title",
                  NAME: lit("Label"),
                }),
              );
            },
          },
        }),
      ],
    },
  ).code;
  return { helpers, bundles, injection };
}
const own = host(true, (req) => {
  const tpl = req("@babel/template");
  assert.equal(tpl.default.statement, tpl.statement);
  const reference = require("@babel/template").default,
    other = secondary("@babel/template").default;
  for (const [i, run] of cases.entries()) {
    const expected = probe(run, reference);
    assert.equal(probe(run, other), expected, "secondary version at " + i);
    assert.equal(probe(run, tpl.default), expected, "result " + i);
  }
  for (const [i, run] of bad.entries())
    for (const api of [reference, other, tpl.default])
      assert.throws(() => probe(run, api), "refusal " + i);
  return caller(req);
});
assert.deepEqual(own, host(false, caller));
console.log(
  cases.length,
  "builds and",
  bad.length,
  "refusals matched two versions,",
  own.helpers.length,
  "helpers, four bundle formats and Refresh injection matched",
);
