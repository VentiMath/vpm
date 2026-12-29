"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const j = require("vjscodeshift");
const { applyTransform } = require("vjscodeshift/dist/testUtils.js");
const expr = (name) => j.expressionStatement(j.identifier(name));
const script = () => j(j.program(["one", "two", "three"].map(expr)));
test("partial object and predicate searches retain their source root", () => {
  const root = script();
  const result = root.find(j.ExpressionStatement, {
    expression: { name: (s) => s === "two" },
  });
  assert.equal(result.size(), 1);
  assert.equal(result.get("expression").node.name, "two");
  assert.equal(
    result.replaceWith(expr("changed")).toSource(),
    "one;\nchanged;\nthree;",
  );
  assert.equal(j.match(Object.create({ x: 1 }), { x: 1 }), false);
});
test("collections retain sibling positions across a sequence of edits", () => {
  const root = script(),
    list = root.find(j.ExpressionStatement);
  list.at(-1).insertBefore(expr("before"));
  list.at(0).insertAfter(expr("after"));
  list.at(1).remove();
  assert.equal(root.toSource(), "one;\nafter;\nbefore;\nthree;");
  assert.equal(list.at(42).size(), 0);
});
test("filters and path selection wrap the existing nodes", () => {
  const selected = script()
    .find(j.Identifier)
    .filter((_, i) => i !== 1);
  assert.deepEqual(
    selected.nodes().map((n) => n.name),
    ["one", "three"],
  );
  assert.deepEqual(
    selected.paths().map((p) => j(p).toSource()),
    ["one", "three"],
  );
  assert.equal(selected.length, 2);
});
test("a custom parser runs without any installed parser peer", () => {
  const custom = {
    parse(source) {
      return { type: "Program", start: 0, end: source.length, body: [] };
    },
  };
  assert.equal(j.withParser(custom)("// comment").toSource(), "// comment");
  assert.throws(() => j.withParser("unknown"), RangeError);
});
test("test adapter supports direct, default and async transforms", async () => {
  const opts = { parser: "tsx" },
    file = { source: "test" };
  assert.equal(
    applyTransform(() => undefined, opts, file),
    "",
  );
  const text = await applyTransform(
    {
      default: async (input, api) => {
        assert.equal(api.j, api.jscodeshift);
        return " " + input.source + "\n";
      },
    },
    opts,
    file,
  );
  assert.equal(text, "test");
});
test("ES module shares the CommonJS factory", async () => {
  const loaded = await import("vjscodeshift");
  assert.equal(loaded.default, j);
  assert.equal(loaded.withParser, j.withParser);
});
