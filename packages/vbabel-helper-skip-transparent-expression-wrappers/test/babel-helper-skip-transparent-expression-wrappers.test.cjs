"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vbabel-helper-skip-transparent-expression-wrappers");
const {
  isTransparentExprWrapper: isWrapper,
  skipTransparentExprWrapperNodes: nodeOf,
  skipTransparentExprWrappers: pathOf,
} = api;
const types = [
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "TSTypeAssertion",
  "ParenthesizedExpression",
  "TypeCastExpression",
];
const leaf = Object.freeze({ type: "Identifier", name: "record" });

test("both modules expose the same three helpers", async () => {
  const esm =
    await import("vbabel-helper-skip-transparent-expression-wrappers");
  assert.deepEqual(Object.keys(api).sort(), [
    "isTransparentExprWrapper",
    "skipTransparentExprWrapperNodes",
    "skipTransparentExprWrappers",
  ]);
  for (const key of Object.keys(api)) assert.equal(esm[key], api[key]);
});
test("mixed nested types and parentheses keep the exact original expression", () => {
  let node = leaf;
  for (const type of types) {
    node = Object.freeze({ type, expression: node });
    assert(isWrapper(node));
    assert.equal(nodeOf(node), leaf);
  }
  for (const empty of [null, undefined]) {
    assert.equal(isWrapper(empty), false);
    assert.equal(nodeOf(empty), empty);
  }
});
test("syntax with its own evaluation boundary is opaque", () => {
  for (const type of [
    "TSInstantiationExpression",
    "OptionalMemberExpression",
    "ChainExpression",
    "CallExpression",
    "AwaitExpression",
    "SequenceExpression",
    "UnaryExpression",
    "ExpressionStatement",
    "constructor",
    "__proto__",
  ]) {
    const node = {
      type,
      get expression() {
        throw new Error("looked inside an opaque node");
      },
    };
    assert.equal(isWrapper(node), false);
    assert.equal(nodeOf({ type: "TSAsExpression", expression: node }), node);
  }
});
test("paths retain traversal state and descend once per expression", () => {
  let count = 0;
  const bottom = {
    node: leaf,
    get() {
      throw Error("unexpected get");
    },
  };
  const parent = types.reduce(
    (child, type) => ({
      node: { type, expression: child.node },
      get(key) {
        assert.equal(key, "expression");
        count++;
        return child;
      },
    }),
    bottom,
  );
  assert.equal(pathOf(parent), bottom);
  assert.equal(count, types.length);
  const removed = { node: null };
  assert.equal(pathOf(removed), removed);
});
test("deep chains terminate without recursion, cycles fail on nodes and paths", () => {
  let x = leaf;
  for (let i = 0; i < 50000; i++)
    x = { type: types[i % types.length], expression: x };
  assert.equal(nodeOf(x), leaf);
  const a = { type: "TSAsExpression" };
  a.expression = { type: "TSNonNullExpression", expression: a };
  assert.throws(
    () => nodeOf({ type: "TSTypeAssertion", expression: a }),
    /Cyclic/,
  );
  function path(node) {
    return {
      node,
      get() {
        return path(node.expression);
      },
    };
  }
  assert.throws(() => pathOf(path(a)), /Cyclic/);
});
