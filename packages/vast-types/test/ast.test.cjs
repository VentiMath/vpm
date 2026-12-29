"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const ast = require("vast-types"),
  { builders: b, namedTypes: n, NodePath, visit } = ast;
const variable = (name) =>
  b.variableDeclaration("let", [b.variableDeclarator(b.identifier(name))]);
test("new and removed bindings are visible to a previously queried scope", () => {
  const p = new NodePath(b.program([variable("before")]));
  const scope = p.scope;
  assert.equal(scope.declares("before"), true);
  p.get("body", 0, "declarations", 0, "id").replace(b.identifier("after"));
  assert.equal(scope.lookup("before"), null);
  assert.equal(scope.lookup("after"), scope);
  p.get("body").unshift(variable("constructor"));
  assert.equal(scope.lookup("constructor"), scope);
  p.get("body", 0, "declarations", 0).prune();
  assert.equal(scope.lookup("constructor"), null);
  assert.equal(p.value.body.length, 1);
});
test("nested parameters, destructured bindings and outer imports resolve to their owner", () => {
  const fn = {
    type: "FunctionDeclaration",
    id: b.identifier("use"),
    params: [
      b.objectPattern([
        b.objectProperty(b.identifier("item"), b.identifier("local")),
      ]),
    ],
    body: b.blockStatement([b.returnStatement(b.identifier("local"))]),
  };
  const root = new NodePath(
    b.program([
      b.importDeclaration(
        [b.importSpecifier(b.identifier("src"), b.identifier("api"))],
        b.literal("module"),
      ),
      fn,
    ]),
  );
  const inner = root.get("body", 1, "body", "body", 0).scope;
  assert.equal(inner.lookup("api"), root.scope);
  assert.equal(inner.lookup("local"), inner);
  assert.equal(inner.lookup("use"), root.scope);
  assert.equal(inner.lookup("item"), null);
});
test("sibling identity survives insertion, replacement and pruning during iteration", () => {
  const list = new NodePath(["a", "b", "c"].map((x) => b.identifier(x)));
  const end = list.get("2");
  const seen = [];
  list.each((p) => {
    seen.push(p.node.name);
    if (p.node.name === "a") p.insertAfter(b.identifier("q"));
    if (p.node.name === "b") p.prune();
  });
  assert.deepEqual(seen, ["a", "b", "c"]);
  assert.equal(end, list.get(2));
  const [first, last] = end.replace(b.identifier("d"), b.identifier("e"));
  assert.equal(first, end);
  assert.equal(last, list.get(3));
  assert.deepEqual(
    list.value.map((x) => x.name),
    ["a", "q", "d", "e"],
  );
});
test("a JSX node is visited once without traversing parser bookkeeping or name aliases", () => {
  const tag = b.jsxElement(
    b.jsxOpeningElement(
      b.jsxIdentifier("Panel"),
      [b.jsxAttribute(b.jsxIdentifier("title"), b.stringLiteral("Hello"))],
      true,
    ),
    null,
    [],
  );
  tag.tokens = [b.identifier("skip")];
  tag.original = tag;
  const names = [];
  visit(tag, {
    visitIdentifier(p) {
      names.push(p.node.name);
      return false;
    },
  });
  assert.deepEqual(names, ["Panel", "title"]);
  assert.equal(n.Expression.check(tag), true);
  assert.equal(n.Node.check(b.commentBlock("note")), false);
  assert.throws(() => b.identifier(null), TypeError);
});
test("visitors respect subtree stops, replacements and abort", () => {
  const root = b.program(
    ["a", "b", "c"].map((k) => b.expressionStatement(b.identifier(k))),
  );
  visit(root, {
    visitIdentifier(p) {
      if (p.node.name === "b") this.abort();
      return b.identifier("renamed");
    },
  });
  assert.deepEqual(
    root.body.map((x) => x.expression.name),
    ["renamed", "b", "c"],
  );
  assert.throws(() => visit(root, { visitIdentifier() {} }), /traverse/);
});
test("builders allocate independent defaults and equivalence skips source locations", () => {
  const orig = b.jsxOpeningElement(b.jsxIdentifier("Alert"));
  const other = b.jsxOpeningElement.from({ name: b.jsxIdentifier("Alert") });
  orig.loc = { start: { line: 1, column: 0 }, end: { line: 1, column: 8 } };
  assert.ok(n.SourceLocation.check(orig.loc));
  assert.ok(ast.astNodesAreEquivalent(orig, other));
  other.attributes.push(b.jsxAttribute(b.jsxIdentifier("open")));
  assert.equal(orig.attributes.length, 0);
  const path = [];
  assert.equal(ast.astNodesAreEquivalent(orig, other, path), false);
  assert.deepEqual(path, ["attributes"]);
});
test("module entry points expose the same classes", async () => {
  const mod = await import("vast-types");
  assert.equal(mod.NodePath, NodePath);
  assert.equal(mod.default, ast);
});
test("generic alias and parameter references participate in ordered identifier queries", () => {
  const alias = {
    type: "TSTypeAliasDeclaration",
    id: b.identifier("Box"),
    typeParameters: {
      type: "TSTypeParameterDeclaration",
      params: [{ type: "TSTypeParameter", name: "T" }],
    },
    typeAnnotation: {
      type: "TSTypeReference",
      typeName: b.identifier("Value"),
      typeParameters: {
        type: "TSTypeParameterInstantiation",
        params: [b.identifier("T")],
      },
    },
  };
  const names = [];
  visit(alias, {
    visitIdentifier(p) {
      names.push(p.node.name);
      this.traverse(p);
    },
  });
  assert.deepEqual(names, ["T", "Box", "T", "Value"]);
});
