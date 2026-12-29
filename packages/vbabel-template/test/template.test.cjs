"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vbabel-template"),
  t = require("vbabel-types");
function setup(expression) {
  let parses = 0;
  const template = api.createTemplate({
    parse(source, options) {
      parses++;
      assert.equal(options.sourceType, "module");
      return {
        program: t.program([t.expressionStatement(expression(source))]),
      };
    },
  });
  return { template, parses: () => parses };
}
test("a compiled template parses once and each result owns its syntax", () => {
  const { template, parses } = setup(() =>
    t.callExpression(t.identifier("fn"), [
      t.identifier("ARG"),
      t.identifier("ARG"),
    ]),
  );
  const builder = template.expression("fn(ARG,ARG)");
  assert.equal(parses(), 0);
  const arg = t.identifier("input"),
    a = builder({ ARG: arg }),
    b = builder({ ARG: "other" });
  assert.equal(parses(), 1);
  assert.equal(a.arguments[0], arg);
  assert.notEqual(a.arguments[1], arg);
  a.callee.name = "modified";
  assert.equal(b.callee.name, "fn");
  assert.equal(b.arguments[0].name, "other");
});
test("list expansion does not shift later arguments", () => {
  const { template } = setup(() =>
    t.callExpression(
      t.identifier("fn"),
      ["A", "B", "C"].map((n) => t.identifier(n)),
    ),
  );
  const build = template.expression("fn(A,B,C)");
  const args = build({
    A: [t.identifier("one"), t.identifier("two")],
    B: null,
    C: "end",
  }).arguments;
  assert.deepEqual(
    args.map((a) => a.name),
    ["one", "two", "end"],
  );
  assert.throws(() => build({ A: null, B: null }), /substitution/);
  assert.throws(() => build({ A: null, B: null, C: null, D: [] }), /Unknown/);
});
test("own keys only, even with a prototype-shaped placeholder", () => {
  const { template } = setup(() => t.identifier("__proto__"));
  const build = template.expression("__proto__", {
    placeholderWhitelist: new Set(["__proto__"]),
  });
  assert.throws(() => build({}), /substitution/);
  assert.equal(build({ ["__proto__"]: "value" }).name, "value");
});
test("tagged source is cached by call site and interpolation values stay local", () => {
  const { template, parses } = setup((text) =>
    t.identifier(text.trim().slice(1, -1).trim()),
  );
  const run = (value) => template.expression.ast`${value}`;
  assert.equal(run("first").name, "first");
  assert.equal(run("second").name, "second");
  assert.equal(parses(), 1);
});
test("AST mode leaves ordinary uppercase identifiers alone", () => {
  const { template } = setup(() => t.identifier("TITLE"));
  assert.equal(template.expression.ast("TITLE").name, "TITLE");
  assert.equal(template.expression("TITLE")({ TITLE: "label" }).name, "label");
  assert.throws(() =>
    template.expression("TITLE", {
      placeholderPattern: /x/,
      syntacticPlaceholders: true,
    }),
  );
});
test("syntax errors keep the parser location and include a code frame", () => {
  const template = api.createTemplate({
    parse() {
      const e = new SyntaxError("bad");
      e.loc = { line: 2, column: 0 };
      throw e;
    },
  });
  assert.throws(
    () => template.statement.ast("return ?"),
    (e) =>
      e instanceof SyntaxError &&
      e.loc.line === 2 &&
      e.message.includes("return ?") &&
      e.message.includes("^"),
  );
});
test("ESM and CommonJS expose the same formatters", async () => {
  const m = await import("vbabel-template");
  assert.equal(m.default, api.default);
  for (const key of [
    "program",
    "statement",
    "expression",
    "statements",
    "smart",
  ])
    assert.equal(m[key], api.default[key]);
});
