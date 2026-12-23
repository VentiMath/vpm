const test = require("node:test"),
  assert = require("node:assert/strict");
const t = require("vcss-tree");
test("ESM, traversal and independent plain copies", async () => {
  assert.equal((await import("vcss-tree")).parse, t.parse);
  const a = t.parse("section:is(.a,.b) > button[disabled]:not(.x)", {
    context: "selectorList",
  });
  assert.equal(t.findAll(a, (x) => x.type === "ClassSelector").length, 3);
  const copy = t.toPlainObject(t.clone(a));
  assert.ok(a.children instanceof t.List);
  assert.equal(copy.children.constructor, Array);
  t.find(copy, (x) => x.type === "ClassSelector").name = "changed";
  assert.equal(t.generate(a), "section:is(.a,.b)>button[disabled]:not(.x)");
  assert.equal(
    t.generate(t.fromPlainObject(copy)),
    "section:is(.changed,.b)>button[disabled]:not(.x)",
  );
  const visited = [];
  t.walk(a, {
    enter(n) {
      if (n.type === "PseudoClassSelector") return t.walk.skip;
      visited.push(n.type);
    },
  });
  assert.ok(!visited.includes("ClassSelector"));
});
test("declaration delimiters, custom properties and recovery", () => {
  const errors = [];
  const items = t.parse(
    'color: red;bad;--note: "a;b";display: grid!important',
    {
      context: "declarationList",
      parseValue: false,
      onParseError: (e) => errors.push(e),
    },
  ).children;
  assert.equal(errors.length, 1);
  assert.equal(items[2].value.value, ' "a;b"');
  assert.equal(items.last.important, true);
  assert.throws(() => t.parse("a,", { context: "selectorList" }), SyntaxError);
  assert.throws(
    () => t.parse("f(".repeat(150), { context: "value" }),
    RangeError,
  );
});
test("forked grammar isolation, range, repetition and order", () => {
  const fork = t.fork({
    types: { demo: "<length [0,∞]> || auto" },
    properties: { widget: "<demo>#", display: "| grid-lanes" },
  });
  for (const v of ["auto 3px", "1em auto", "2px,auto"])
    assert.ok(fork.lexer.matchProperty("widget", v).matched);
  for (const v of ["auto auto", "1em,", "-4px", "bad"])
    assert.ok(fork.lexer.matchProperty("widget", v).error);
  assert.ok(fork.lexer.matchProperty("display", "grid-lanes").matched);
  assert.ok(!t.lexer.matchProperty("display", "grid-lanes").matched);
  assert.ok(t.lexer.matchProperty("width", "calc(100% - 10px)").matched);
  assert.ok(t.lexer.matchProperty("width", "calc(100% - var(--x))").error);
  assert.ok(!t.lexer.matchProperty("constructor", "initial").matched);
});
test("bounded cyclic definitions and variable fallback", () => {
  const f = t.fork({ types: { loop: "<loop>" } });
  assert.ok(f.lexer.matchType("loop", "x").error);
  assert.equal(
    t.generate(t.parse("var(--a, 1rem) var(--b)", { context: "value" })),
    "var(--a, 1rem) var(--b)",
  );
});
