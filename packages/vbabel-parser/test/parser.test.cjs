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
test("class contracts and property suffixes preserve runtime initializers", () => {
  const [t] = parse(
    "class Editor implements ui.Store<number>, Disposable { label?: string; private buffer!: Uint8Array; count = read(); }",
    opts,
  ).program.body;
  assert.equal(t.implements[0].type, "TSClassImplements");
  assert.equal(t.implements[0].expression.property.name, "Store");
  assert.equal(t.implements[1].expression.name, "Disposable");
  const [optional, definite, value] = t.body.body;
  assert.equal(optional.optional, true);
  assert.equal(definite.definite, true);
  assert.equal(value.value.callee.name, "read");
  for (const invalid of [
    "class Row { value!; }",
    "class Row { value?!: number; }",
    "class Row implements { }",
  ])
    assert.throws(() => parse(invalid, opts), SyntaxError);
  assert.throws(() => parse("class Row { item?: T }"), SyntaxError);
});
test("declarations, overloads, predicates and function-valued arrow results", () => {
  const ast = parse(
    [
      'declare module "*.txt" { const text: string; export default text; }',
      "declare global { interface Window { item?: string } }",
      "declare const enabled: boolean;",
      "function select<T>(p:(x:unknown)=>x is T): T;",
      "function select(p: unknown) { return read(); }",
      "const on = (cb: () => void): (() => void) => { return () => cb(); };",
      "export = enabled ? start() : stop();",
    ].join("\n"),
    opts,
  ).program.body;
  assert.deepEqual(
    ast.map((v) => v.type),
    [
      "TSModuleDeclaration",
      "TSModuleDeclaration",
      "VariableDeclaration",
      "TSDeclareFunction",
      "FunctionDeclaration",
      "VariableDeclaration",
      "TSExportAssignment",
    ],
  );
  assert.equal(ast[2].declare, true);
  assert.equal(ast[4].body.body[0].argument.callee.name, "read");
  assert.equal(ast[5].declarations[0].init.body.type, "BlockStatement");
  assert.equal(ast[6].expression.alternate.callee.name, "stop");
  assert.throws(() => parse("const missing: T;", opts), SyntaxError);
});
test("type templates use type expressions and only tagged templates allow invalid escapes", () => {
  const type =
    "type Stem<K> = K extends `${infer Prefix}_id` ? Prefix : never;";
  assert.equal(
    parse(type, opts).program.body[0].typeAnnotation.type,
    "TSConditionalType",
  );
  const tag = parseExpression("String.raw`\\underbrace{a}${read()}`", opts);
  assert.equal(tag.quasi.quasis[0].value.cooked, null);
  assert.equal(tag.quasi.quasis[0].value.raw, "\\underbrace{a}");
  assert.equal(tag.quasi.expressions[0].callee.name, "read");
  assert.throws(() => parseExpression("`\\underbrace`", opts), SyntaxError);
  assert.throws(
    () => parseExpression("String.raw`\\underbrace", opts),
    SyntaxError,
  );
});
test("labeled statements retain nested token expressions and literal slices", () => {
  const source = "radius: vars['sm']; corner: 'var(--sm)';";
  const [first, second] = parse(source, opts).program.body;
  assert.equal(first.type, "LabeledStatement");
  assert.equal(first.label.name, "radius");
  assert.equal(first.body.expression.property.value, "sm");
  assert.equal(source.slice(...second.body.expression.range), "'var(--sm)'");
  assert.throws(() => parse("label:", opts), SyntaxError);
});
test("source edits can target type arguments and interface keys", () => {
  const code =
    "interface Props { readonly run?: (key: string) => void; stop(): boolean; entries: Row<Entry>[] } const cols = memo<Array<Column<Issue>>[]>(() => [], []);";
  const [decl, statement] = parse(code, opts).program.body;
  const [run, stop, entries] = decl.body.body;
  assert.equal(run.type, "TSPropertySignature");
  assert.equal(run.readonly && run.optional, true);
  assert.equal(code.slice(...run.key.range), "run");
  assert.equal(stop.type, "TSMethodSignature");
  assert.equal(entries.key.name, "entries");
  const array = statement.declarations[0].init.typeArguments.params[0];
  const col = array.elementType.typeArguments.params[0];
  assert.equal(code.slice(...col.range), "Column<Issue>");
  assert.equal(col.typeArguments.params[0].typeName.name, "Issue");
  assert.equal(
    parseExpression("a < b && c > d", opts).type,
    "LogicalExpression",
  );
});
test("dynamic imports opt into the call shape without changing import.meta", () => {
  const legacy = { ...opts, createImportExpressions: false };
  const text = "import('m', {with:{type:'json'}})";
  assert.equal(parseExpression(text, opts).type, "ImportExpression");
  const call = parseExpression(text, legacy);
  assert.equal(call.type, "CallExpression");
  assert.equal(call.arguments.length, 2);
  assert.equal(call.callee.type, "Import");
  assert.equal(text.slice(...call.callee.range), "import");
  assert.equal(parseExpression("import.meta", legacy).type, "MetaProperty");
});
