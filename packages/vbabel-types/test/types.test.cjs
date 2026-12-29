"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  t = require("vbabel-types");
test("ESM, CommonJS and JSX spellings share the builders", async () => {
  const mod = await import("vbabel-types");
  for (const key of Object.keys(t)) assert.equal(mod[key], t[key], key);
  assert.equal(mod.jsxElement, mod.jSXElement);
  const item = t.jsxElement(
    t.jsxOpeningElement(t.jsxIdentifier("Panel"), [], true),
    null,
    [],
  );
  assert.ok(t.isExpression(item));
  assert.equal(t.isIdentifier(item), false);
  assert.equal(t.isType("TSAsExpression", "Expression"), true);
  assert.equal(t.isType("constructor", "__proto__"), false);
  assert.equal(t.isNode({ type: "__proto__" }), false);
});
test("fields are checked and defaults are distinct per syntax tree", () => {
  const a = t.program([]),
    b = t.program([]);
  assert.notEqual(a.directives, b.directives);
  assert.deepEqual(t.file(a, [], [{}]).tokens, [{}]);
  assert.throws(() => t.identifier(2), TypeError);
  assert.throws(() => t.variableDeclaration("unknown", []), TypeError);
  assert.throws(
    () => t.memberExpression(t.identifier("a"), t.stringLiteral("b")),
    TypeError,
  );
  assert.ok(
    t.isMemberExpression(
      t.memberExpression(t.identifier("a"), t.stringLiteral("b"), true),
    ),
  );
  assert.throws(() => t.templateLiteral([], []), TypeError);
  assert.throws(() => t.assertStatement(t.identifier("a")), TypeError);
});
test("declarations, parameters and assignments are distinct", () => {
  const arg = t.identifier("__proto__");
  const fn = t.arrowFunctionExpression([arg], t.numericLiteral(10));
  assert.equal(t.getOuterBindingIdentifiers(fn).__proto__, arg);
  assert.equal(Object.getPrototypeOf(t.getBindingIdentifiers(fn)), null);
  assert.equal(
    t.getAssignmentIdentifiers(t.unaryExpression("!", arg)).__proto__,
    undefined,
  );
  assert.equal(
    t.getAssignmentIdentifiers(
      t.assignmentExpression("=", arg, t.nullLiteral()),
    ).__proto__,
    arg,
  );
  const data = t.valueToNode({ ["__proto__"]: 1 }).properties[0];
  assert.ok(data.computed && t.isStringLiteral(data.key));
});
test("copying retains comment sharing without mutating the source", () => {
  const original = t.addComment(t.identifier("name"), "leading", " test ");
  original.loc = { start: { line: 2, column: 0 } };
  original.extra = { raw: "name" };
  const copy = t.cloneNode(original, true, true);
  copy.name = "next";
  copy.extra.raw = "next";
  copy.leadingComments[0].value = " changed ";
  assert.equal(original.name, "name");
  assert.equal(original.extra.raw, "name");
  assert.equal(original.leadingComments[0].value, " test ");
  assert.equal(copy.loc, null);
  const f = t.file(t.program([]), original.leadingComments);
  f.program.leadingComments = original.leadingComments;
  const clone = t.cloneNode(f);
  assert.equal(clone.comments[0], clone.program.leadingComments[0]);
});
test("traversal keeps child order, holes, exits and explicit stop", () => {
  const a = t.arrayExpression([
    null,
    t.identifier("first"),
    t.arrayExpression([t.identifier("second")]),
    t.identifier("last"),
  ]);
  const hits = [];
  assert.equal(
    t.traverseFast(a, (n) => {
      if (n !== a && t.isArrayExpression(n)) return t.traverseFast.skip;
      if (n.name) hits.push(n.name);
      if (n.name === "last") return t.traverseFast.stop;
    }),
    true,
  );
  assert.deepEqual(hits, ["first", "last"]);
  const indices = [];
  t.traverse(a, {
    enter(n, p) {
      if (t.isIdentifier(n)) indices.push(p.at(-1).index);
    },
    exit(n) {
      if (n === a) indices.push("exit");
    },
  });
  assert.deepEqual(indices, [1, 0, 3, "exit"]);
  let deep = t.identifier("x");
  for (let i = 0; i < 20000; i++)
    deep = { type: "UnaryExpression", argument: deep };
  let seen = 0;
  t.traverseFast(deep, () => {
    seen++;
  });
  assert.equal(seen, 20001);
});
test("template cooking and JSX whitespace", () => {
  assert.equal(t.templateElement({ raw: "a\\nb" }).value.cooked, "a\nb");
  assert.equal(t.templateElement({ raw: "\\xgg" }).value.cooked, null);
  assert.throws(() => t.templateElement({ raw: "x`y" }));
  const text = t.react.buildChildren({
    children: [
      t.jsxText(" Hi\n   There\n "),
      t.jsxExpressionContainer(t.jsxEmptyExpression()),
    ],
  });
  assert.deepEqual(
    text.map((x) => x.value),
    [" Hi There"],
  );
});
