"use strict";
const assert = require("node:assert/strict");
const { join } = require("node:path"),
  { pathToFileURL } = require("node:url");
const { isolated, suites } = require("./ast-cli.cjs");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const a = candidate("vast-types"),
  ref = require("./ast-control/node_modules/ast-types");
const variants = [
  ["identifier", ["input"]],
  ["jsxIdentifier", ["Badge"]],
  ["jsxText", ["hello"]],
  ["literal", [false]],
  ["literal", ["value"]],
  ["numericLiteral", [0]],
  ["booleanLiteral", [true]],
  ["stringLiteral", ['a"b']],
  ["commentBlock", ["keep"]],
  ["arrayExpression", [[]]],
  ["objectExpression", [[]]],
  ["jsxEmptyExpression", []],
];
function combinations(b) {
  const id = b.identifier("foo"),
    ax = b.jsxIdentifier("X"),
    opt = b.jsxAttribute(b.jsxIdentifier("label"), b.stringLiteral("Math"));
  return [
    b.jsxElement(b.jsxOpeningElement(ax, [opt], true), null, []),
    b.importDeclaration(
      [b.importSpecifier(id), b.importSpecifier(id, b.identifier("bar"))],
      b.stringLiteral("ui"),
    ),
    b.jsxFragment(b.jsxOpeningFragment(), b.jsxClosingFragment(), [
      b.jsxExpressionContainer(id),
    ]),
    b.jsxAttribute(ax),
    b.jsxExpressionContainer(b.jsxEmptyExpression()),
    b.objectProperty(id, b.booleanLiteral(true)),
    b.property("init", id, b.literal(false)),
    b.conditionalExpression(
      b.binaryExpression("===", id, b.numericLiteral(1)),
      b.literal(null),
      b.literal("other"),
    ),
  ];
}
const json = (x) => JSON.parse(JSON.stringify(x));
for (const [key, args] of variants)
  assert.deepEqual(
    json(a.builders[key](...args)),
    json(ref.builders[key](...args)),
    key,
  );
assert.deepEqual(
  json(combinations(a.builders)),
  json(combinations(ref.builders)),
);
function trace(api) {
  const b = api.builders,
    root = b.program(
      ["a", "b", "c"].map((s) => b.expressionStatement(b.identifier(s))),
    );
  const top = new api.NodePath(root),
    items = top.get("body");
  const tail = items.get(2);
  items.get(0).insertAfter(b.expressionStatement(b.identifier("added")));
  const events = [tail.name, tail === items.get(3)];
  items.get(0).prune();
  events.push(tail.name, tail === items.get(2));
  api.visit(root, {
    visitIdentifier(p) {
      events.push([p.value.name, p.parent.node.type]);
      if (p.value.name === "b") return b.identifier("next");
      return false;
    },
  });
  return [events, root.body.map((n) => n.expression.name)];
}
assert.deepEqual(trace(a), trace(ref));
function rename(api) {
  const b = api.builders;
  const root = new api.NodePath(
    b.program([
      b.variableDeclaration("const", [
        b.variableDeclarator(b.identifier("previous"), b.literal(1)),
      ]),
    ]),
  );
  const scope = root.scope;
  assert.ok(scope.declares("previous"));
  root.get("body", 0, "declarations", 0, "id").replace(b.identifier("updated"));
  return [scope.declares("previous"), scope.declares("updated")];
}
assert.deepEqual(rename(ref), [true, false]);
assert.deepEqual(rename(a), [false, true]);
const samples = [
  "// retain the licence\nimport {Badge} from 'ui';\nconst x = <Badge density='compact'/>;\n",
  'type Props = {name:string}; export const View=({name}:Props)=><Badge density="compact">{name}</Badge>;',
  "const f = () => <><a/><Badge {...props} density='compact'/></>;",
  "const test = (n: number) => <Shell><Badge density={n > 0 ? 'compact' : 'normal'} /></Shell>;",
  "const text='density'; /* unchanged */ const item=<Badge density='compact' />;",
  "import type {Size} from 'mod'; export function f<T>(a:T, count?: number){ return <Badge density={count} item={a} />; }",
];
function edits(j) {
  const results = [];
  for (const sample of samples) {
    const root = j(sample);
    const names = root
      .find(j.JSXIdentifier)
      .nodes()
      .map((n) => n.name);
    const attr = root.find(j.JSXAttribute, { name: { name: "density" } });
    assert.equal(attr.size(), 1);
    attr.replaceWith((p) =>
      j.jsxAttribute(j.jsxIdentifier("size"), p.node.value),
    );
    const printed = root.toSource();
    assert.equal(
      j(printed)
        .find(j.JSXAttribute, { name: { name: "size" } })
        .size(),
      1,
    );
    results.push({ names, printed });
  }
  const scoped = j(
    "const value=1; function inner(value:number){return value} const result=value + obj.value;",
  );
  scoped
    .find(j.VariableDeclarator, { id: { name: "value" } })
    .renameTo("score");
  const out = scoped.toSource();
  assert.match(out, /return value/);
  assert.match(out, /score \+ obj.value/);
  results.push(out);
  const imports = j("// setup\nimport {a} from 'm';\nexport const v = a();");
  imports
    .find(j.ImportDeclaration)
    .insertAfter(
      j.importDeclaration(
        [j.importSpecifier(j.identifier("b"))],
        j.stringLiteral("other"),
      ),
    );
  results.push(imports.toSource());
  return results;
}
async function main() {
  const mod = await import(
    pathToFileURL(
      join(
        __dirname,
        "ast-control/node_modules/@astryxdesign/cli/src/codemods/transforms/v0.0.13/toolbar-density-to-size.mjs",
      ),
    ).href
  );
  function run(side) {
    return isolated(side, (_, local) => {
      const j = local("jscodeshift").withParser("tsx");
      const code = mod.default(
        {
          source:
            "// preserve\nconst controls = <XDSToolbar density='compact' label='Review' />;",
          path: "page.tsx",
        },
        { j, jscodeshift: j },
        {},
      );
      assert.match(code, /size=['"]sm['"]/);
      return [code, ...edits(j)];
    });
  }
  assert.deepEqual(run("vpm"), run("upstream"));
  console.log(
    "Builder shapes, mutation trace and nine Recast/CLI rewrites matched",
  );
  if (process.versions.bun) assert.equal(suites("vpm"), suites("upstream"));
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
