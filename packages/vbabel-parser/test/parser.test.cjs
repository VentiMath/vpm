"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { parse, parseExpression } = require("vbabel-parser");
const opts = {
  sourceType: "module",
  plugins: ["typescript", "jsx"],
  ranges: true,
};
test("generic arrows remain callable with JSX enabled", () => {
  const { body } = parse(
    "const clone = <T>(arg: T): T => arg; const view = <p>{clone(text)}</p>",
    opts,
  ).program;
  const arrow = body[0].declarations[0].init;
  assert.equal(arrow.type, "ArrowFunctionExpression");
  assert.equal(arrow.typeParameters.extra.raw, "<T>");
  assert.equal(arrow.params[0].name, "arg");
  assert.equal(
    body[1].declarations[0].init.children[0].expression.callee.name,
    "clone",
  );
});
test("scopes, patterns and exact slices across UTF-16 and CRLF", () => {
  const text =
    "// 🐳\r\nfunction f({x: alias}, ...args: Row[]) { const fields = {alias, args} satisfies Row; return db?.doc('id')?.set(fields!) }";
  const file = parse(text, opts),
    fn = file.program.body[0];
  assert.equal(file.comments[0].value, " 🐳");
  assert.equal(fn.loc.start.line, 2);
  assert.equal(fn.params[0].properties[0].value.name, "alias");
  assert.equal(text.slice(...fn.params[1].argument.range), "args");
  const write = fn.body.body[1].argument;
  assert.equal(write.type, "OptionalCallExpression");
  assert.equal(write.callee.property.name, "set");
  assert.equal(write.arguments[0].expression.name, "fields");
  const payload = fn.body.body[0].declarations[0].init;
  assert.equal(text.slice(...payload.expression.range), "{alias, args}");
});
test("nested templates, comments and regexes never invent calls", () => {
  const value = parseExpression("`a\\x2f${fn(`b${id}`)}/c`");
  assert.deepEqual(
    value.quasis.map((x) => x.value.cooked),
    ["a/", "/c"],
  );
  assert.equal(value.expressions[0].arguments[0].expressions[0].name, "id");
  assert.equal(
    parseExpression("/doc[(]/.test(s) ? n / 2 : 0").consequent.operator,
    "/",
  );
  assert.equal(parseExpression("x._value ?? 0").left.property.name, "_value");
});
test("preserve expression precedence, holes, nullish values and bigint", () => {
  const a = parseExpression("[, null, 25n, a + b * c, (n ?? m) || 1]");
  assert.equal(a.elements[0], null);
  assert.equal(a.elements[1].type, "NullLiteral");
  assert.equal(a.elements[2].value, 25n);
  assert.equal(a.elements[3].right.operator, "*");
  assert.equal(a.elements[4].left.extra.parenthesized, true);
});
test("reject incomplete source instead of returning incomplete calls", () => {
  for (const s of [
    "db.doc('a'",
    "const x =",
    "`ab${id}",
    "const x = <p></q>",
    "/*",
    "const t: Thing = ;",
    "foo(,b)",
    "function f(x) {",
  ])
    assert.throws(() => parse(s, opts), SyntaxError);
  assert.throws(() => parseExpression("a b"), SyntaxError);
});
test("common labels exposed to Babel Core", () => {
  const { tokTypes } = require("vbabel-parser");
  assert.equal(tokTypes.name.label, "name");
  assert.equal(tokTypes._function.keyword, "function");
  assert.equal(tokTypes.arrow.label, "=>");
});
test("TSX text, literal backslashes, hyphens and generic base types", () => {
  const result = parse(
    String.raw`class View extends Base<Props, State> { render() { return (<div data-1p-ignore="true" label="\\textit &amp; \n">=That's it</div>); } }`,
    opts,
  ).program.body[0];
  assert.equal(result.superTypeArguments.type, "TSTypeParameterInstantiation");
  const el = result.body.body[0].body.body[0].argument;
  assert.equal(el.children[0].value, "=That's it");
  assert.equal(el.openingElement.attributes[0].name.name, "data-1p-ignore");
  assert.equal(
    el.openingElement.attributes[1].value.value,
    String.raw`\\textit & \n`,
  );
});
test("destructuring defaults and a postcondition pagination loop", () => {
  const tree = parse(
    "const {item: {id} = {}} = data; do { next(); } while (more);",
    opts,
  );
  assert.equal(tree.program.body[1].type, "DoWhileStatement");
});

test("TypeScript override is contextual on derived class members", () => {
  const members = parse(
    `class Rows extends Map<string, number> {
    override set(key: string, row: number) { return super.set(key, row); }
    public static override readonly label: string = "Rows";
    override() {}
    override: number;
    override
    next() {}
  }`,
    opts,
  ).program.body[0].body.body;
  assert.deepEqual(
    members.map((m) => [m.key.name, !!m.override]),
    [
      ["set", true],
      ["label", true],
      ["override", false],
      ["override", false],
      ["override", false],
      ["next", false],
    ],
  );
  assert.equal(members[0].kind, "method");
  assert.equal(members[1].readonly, true);
  assert.throws(
    () => parse("class Rows {override set() {}}", opts),
    SyntaxError,
  );
  assert.throws(
    () => parse("class Rows extends Base {override set() {}}"),
    SyntaxError,
  );
});
