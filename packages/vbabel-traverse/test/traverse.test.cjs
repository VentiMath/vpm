"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const t = require("vbabel-types");
const {
  default: walk,
  NodePath,
  Scope,
  Hub,
  visitors,
} = require("vbabel-traverse");
const id = t.identifier,
  statement = (x) => t.expressionStatement(id(x)),
  file = (...nodes) => t.file(t.program(nodes));
const decl = (x, kind = "const") =>
  t.variableDeclaration(kind, [
    t.variableDeclarator(id(x), t.numericLiteral(1)),
  ]);

test("read an outer binding before its declaration and isolate shadowed writes", () => {
  const inner = t.functionDeclaration(
    id("f"),
    [id("value")],
    t.blockStatement([
      t.blockStatement([decl("saved", "var")]),
      t.returnStatement(id("value")),
    ]),
  );
  const tree = file(statement("value"), inner, decl("value"));
  walk(tree, {
    Program(p) {
      const b = p.scope.getBinding("value");
      assert.ok(p instanceof NodePath && p.scope instanceof Scope);
      assert.equal(b.referencePaths[0], p.get("body.0.expression"));
      assert.equal(b.references, 1);
      assert.equal(p.scope.getBinding("saved"), undefined);
      assert.equal(p.get("body.1").scope.getBinding("saved").kind, "var");
      p.scope.rename("value", "outer");
    },
  });
  assert.equal(inner.body.body[1].argument.name, "value");
  assert.equal(tree.program.body[0].expression.name, "outer");
  assert.equal(tree.program.body[2].declarations[0].id.name, "outer");
});
test("a computed property is a reference, an ordinary property name is not", () => {
  const obj = () => t.memberExpression(id("row"), id("key"), true);
  const refs = [];
  walk(
    file(
      t.expressionStatement(obj()),
      t.expressionStatement(t.memberExpression(id("row"), id("key"))),
    ),
    {
      ReferencedIdentifier(p) {
        refs.push(p.node.name);
      },
    },
  );
  assert.deepEqual(refs, ["row", "key", "row"]);
});
test("UID allocation avoids later declarations, free references and previous allocations", () => {
  walk(file(statement("_x"), decl("_x2")), {
    Program(p) {
      assert.equal(p.scope.hasBinding(undefined), false);
      assert.equal(p.scope.hasBinding("process"), false);
      assert.equal(p.scope.hasBinding("Object"), true);
      assert.deepEqual(
        Array.from({ length: 10 }, () => p.scope.generateUid("x")),
        ["_x3", "_x4", "_x5", "_x6", "_x7", "_x8", "_x9", "_x0", "_x1", "_x10"],
      );
    },
  });
});
test("replacements revisit their new nodes and preserve subsequent list positions", () => {
  const tree = file(statement("x"), statement("drop"), statement("y"));
  const seen = [];
  walk(tree, {
    ExpressionStatement(p) {
      const value = p.node.expression.name;
      seen.push(value);
      if (value === "x") p.replaceWith(statement("z"));
      if (value === "drop") p.remove();
      if (value === "y") {
        assert.equal(p.key, 1);
        p.insertBefore(statement("a"));
      }
    },
  });
  assert.deepEqual(seen, ["x", "z", "drop", "y", "a"]);
  assert.deepEqual(
    tree.program.body.map((n) => n.expression.name),
    ["z", "a", "y"],
  );
});
test("scope push groups temporary declarations without reversing them", () => {
  const tree = file(statement("x"));
  walk(tree, {
    Program(p) {
      for (const name of ["temp", "next"]) p.scope.push({ id: id(name) });
      assert.equal(
        p.scope.getBinding("next").path,
        p.get("body.0.declarations.1"),
      );
    },
  });
  assert.deepEqual(
    tree.program.body[0].declarations.map((d) => d.id.name),
    ["temp", "next"],
  );
});
test("nested traversal can stop independently and a later pass still visits everything", () => {
  const tree = file(
    t.blockStatement([statement("a"), statement("b")]),
    statement("c"),
  );
  const seen = [];
  walk(tree, {
    BlockStatement(p) {
      p.traverse({
        Identifier(i) {
          seen.push(i.node.name);
          i.stop();
        },
      });
      p.skip();
    },
    Identifier(p) {
      seen.push(p.node.name);
    },
  });
  assert.deepEqual(seen, ["a", "c"]);
  walk(tree, {
    Identifier(p) {
      seen.push(p.node.name);
    },
  });
  assert.deepEqual(seen.slice(2), ["a", "b", "c"]);
});
test("merged visitors keep states and run exits after descendants", () => {
  const events = [],
    state = { key: "extra" };
  walk(
    file(statement("read")),
    visitors.merge(
      [
        {
          Statement: {
            exit() {
              events.push("end");
            },
          },
        },
        {
          Identifier(p, s) {
            assert.equal(s, state);
            assert.equal(this, state);
            events.push(p.node.name);
          },
        },
      ],
      [{}, state],
    ),
  );
  assert.deepEqual(events, ["read", "end"]);
  assert.throws(() => walk(file(), { NotAType() {} }), /visitor/);
  assert.throws(
    () =>
      walk(file(), {
        Program() {
          return 1;
        },
      }),
    /Visitor/,
  );
});
test("promote an arrow body without invalidating its source path", () => {
  const fn = t.arrowFunctionExpression([], id("item")),
    tree = file(t.expressionStatement(fn));
  walk(tree, {
    ArrowFunctionExpression(p) {
      const body = p.get("body");
      p.ensureBlock();
      assert.equal(body, p.get("body.body.0.argument"));
      assert.equal(body.getFunctionParent(), p);
    },
  });
  assert.equal(fn.body.body[0].type, "ReturnStatement");
});
test("hub provides source and errors, cheap walk can clear locations", () => {
  const tree = file(statement("test"));
  Object.assign(tree.program, { start: 0, end: 4 });
  const hub = new Hub();
  hub.getCode = () => "test;";
  const root = NodePath.get({ parent: tree, key: "program", hub }).setContext();
  assert.equal(root.getSource(), "test");
  assert.ok(root.buildCodeFrameError("message") instanceof SyntaxError);
  assert.equal(
    walk.hasType(tree, "Identifier", ["ExpressionStatement"]),
    false,
  );
  assert.equal(walk.hasType(tree, "Identifier"), true);
  walk.removeProperties(tree);
  assert.equal(tree.program.start, undefined);
});
test("ES import exposes the same callable and path class", async () => {
  const api = await import("vbabel-traverse");
  assert.equal(api.default, walk);
  assert.equal(api.NodePath, NodePath);
});
test("super assignment flags distinguish a strict method from a script", () => {
  const tree = file(
    statement("outside"),
    t.classDeclaration(
      id("C"),
      null,
      t.classBody([
        t.classMethod(
          "method",
          id("go"),
          [],
          t.blockStatement([statement("inside")]),
        ),
      ]),
    ),
  );
  tree.program.sourceType = "script";
  const strict = [];
  walk(tree, {
    ExpressionStatement(p) {
      strict.push(p.isInStrictMode());
    },
  });
  assert.deepEqual(strict, [false, true]);
});
