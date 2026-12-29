"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const { generate } = require("vbabel-generator");
const id = (name) => ({ type: "Identifier", name });
const bin = (operator, left, right) => ({
  type: "BinaryExpression",
  operator,
  left,
  right,
});
test("edits replace stale literal spellings and preserve grouping", () => {
  const n = {
    type: "NumericLiteral",
    value: 4,
    extra: { raw: "3", rawValue: 3 },
  };
  const expression = bin("*", bin("+", id("base"), n), id("scale"));
  assert.equal(generate(expression).code, "(base + 4) * scale");
  assert.equal(
    generate(bin("-", id("a"), bin("-", id("b"), id("c")))).code,
    "a - (b - c)",
  );
  assert.equal(
    generate({
      type: "StringLiteral",
      value: "a\nb",
      extra: { raw: "'z'", rawValue: "z" },
    }).code,
    '"a\\nb"',
  );
});
test("shorthand properties expand on rename", () => {
  const obj = {
    type: "ObjectExpression",
    properties: [
      {
        type: "ObjectProperty",
        key: id("a"),
        value: id("renamed"),
        shorthand: true,
      },
    ],
  };
  assert.equal(generate(obj).code, "{a: renamed}");
  assert.equal(
    generate({ type: "ArrowFunctionExpression", params: [], body: obj }).code,
    "() => ({a: renamed})",
  );
});
test("a mapping names the source identifier at a shared generated position", () => {
  const loc = { start: { line: 4, column: 2 }, identifierName: "before" };
  const result = generate(
    { type: "ExpressionStatement", loc, expression: { ...id("after"), loc } },
    { sourceMaps: true, sourceFileName: "page.js" },
    "\\n\\n\\n  before;",
  );
  assert.equal(result.rawMappings.length, 1);
  const [mark] = result.rawMappings;
  assert.equal(mark.name, "before");
  assert.deepEqual(mark.original, { line: 4, column: 2 });
  assert.equal(result.decodedMap.version, 3);
  assert.equal(result.map, result.map);
  assert.equal(result.map.sources[0], "page.js");
});
test("a license comment shared by nodes appears once", () => {
  const comment = { type: "CommentBlock", value: "! license " };
  const entry = {
    type: "ExpressionStatement",
    expression: id("go"),
    leadingComments: [comment],
  };
  const file = {
    type: "File",
    comments: [comment],
    program: { type: "Program", body: [entry, entry] },
  };
  assert.equal(generate(file).code, "/*! license */ go;\ngo;");
  assert.equal(generate(file, { comments: false }).code, "go;\ngo;");
});
test("reject nodes outside the printer grammar", () => {
  assert.throws(
    () => generate({ type: "UnexpectedExtension" }),
    /Unsupported syntax/,
  );
  assert.equal(generate(id("x")).map, null);
});
test("postcondition loops evaluate the body before their test", () => {
  const { code } = generate({
    type: "DoWhileStatement",
    body: {
      type: "ExpressionStatement",
      expression: {
        type: "UpdateExpression",
        operator: "++",
        prefix: false,
        argument: id("count"),
      },
    },
    test: { type: "BooleanLiteral", value: false },
  });
  assert.equal(Function("let count=0; " + code + "return count")(), 1);
});
test("typed React binding used as a refresh argument drops only its annotation", () => {
  const arg = {
    ...id("Row"),
    typeAnnotation: {
      type: "TSTypeAnnotation",
      typeAnnotation: { type: "TSStringKeyword" },
    },
  };
  assert.equal(
    generate({ type: "CallExpression", callee: id("sign"), arguments: [arg] })
      .code,
    "sign(Row)",
  );
  assert.ok(arg.typeAnnotation);
});
