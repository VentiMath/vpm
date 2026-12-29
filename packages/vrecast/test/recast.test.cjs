"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vrecast"),
  b = api.types.builders;
function input() {
  const node = { type: "Identifier", start: 6, end: 9, name: "one" };
  const parser = {
    parse() {
      return {
        type: "Program",
        start: 0,
        end: 10,
        body: [
          { type: "ExpressionStatement", start: 6, end: 10, expression: node },
        ],
      };
    },
  };
  return api.parse("// hi\none;\n", { parser });
}
test("print preserves untouched ranges through successive edits and reversions", () => {
  const f = input(),
    id = f.program.body[0].expression;
  assert.equal(api.print(f).code, "// hi\none;\n");
  id.name = "three";
  assert.equal(api.print(new api.types.NodePath(f)).code, "// hi\nthree;\n");
  id.name = "one";
  assert.equal(String(api.print(f)), "// hi\none;\n");
  assert.equal(api.print(f.program.body[0]).code, "one;");
});
test("replacements honor quotes and leave surrounding syntax alone", () => {
  const f = input();
  f.program.body[0].expression = b.stringLiteral("it's here");
  assert.equal(
    api.print(f, { quote: "single" }).code,
    "// hi\n'it\\'s here';\n",
  );
});
test("new markup escapes special characters", () => {
  const tag = b.jsxOpeningElement(
    b.jsxIdentifier("Item"),
    [b.jsxAttribute(b.jsxIdentifier("desc"), b.stringLiteral('a<&"'))],
    true,
  );
  assert.equal(api.print(tag).code, '<Item desc="a&lt;&amp;&quot;" />');
});
test("unsupported generated nodes, cycles and missing offsets fail explicitly", () => {
  assert.throws(() => api.print({ type: "Missing" }), /Cannot generate/);
  const expr = b.jsxExpressionContainer(null);
  expr.expression = expr;
  assert.throws(() => api.print(expr), /Circular/);
  assert.throws(
    () =>
      api.parse("abc", {
        parser: { parse: () => ({ type: "Program", body: [] }) },
      }),
    /offset/,
  );
  assert.throws(() => api.parse("abc"), /parser/);
});
test("CJS and ESM share syntax records", async () => {
  const loaded = await import("vrecast");
  assert.equal(loaded.default, api);
  assert.equal(loaded.print(input()).code, "// hi\none;\n");
});
