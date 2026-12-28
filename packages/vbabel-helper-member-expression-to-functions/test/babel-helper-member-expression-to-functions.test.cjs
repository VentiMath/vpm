"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vbabel-helper-member-expression-to-functions");
const id = (name) => ({ type: "Identifier", name });
function attach(handlers) {
  let state;
  const visitor = {};
  const result = api.default(
    {
      traverse(v, s) {
        assert.equal(v, visitor);
        state = s;
      },
    },
    visitor,
    handlers,
  );
  assert.equal(result, undefined);
  return state;
}
test("ESM and CommonJS expose one default visitor", async () => {
  const esm = await import("vbabel-helper-member-expression-to-functions");
  assert.equal(api.default, esm.default);
  assert.equal(api.default.length, 3);
});
test("handlers and capture state are isolated across traversals", () => {
  const input = Object.freeze({ get() {}, other: 42 });
  const a = attach(input),
    b = attach(input);
  assert.equal(a.other, 42);
  assert.equal(a.get, input.get);
  assert.equal(input.memoiser, undefined);
  const expr = id("expr");
  a.memoiser.set(expr, id("saved"), 2);
  assert(!b.memoiser.has(expr));
  assert(a.memoiser.has(expr));
  assert(!a.memoiser.has(id("expr")));
  assert.deepEqual(a.memoiser.get(expr), id("saved"));
  const capture = a.memoiser.get(expr);
  assert.equal(capture.type, "AssignmentExpression");
  assert.equal(capture.right, expr);
  assert.deepEqual(capture.left, id("saved"));
  assert.deepEqual(a.memoiser.get(expr), id("saved"));
});
test("assignment receivers are captured at the earliest executed reference", () => {
  const value = id("value"),
    object = id("object"),
    property = id("name");
  for (const operator of ["=", "+=", "||=", "??="]) {
    let out;
    const seen = [];
    const state = attach({
      memoise(p, n) {
        seen.push(n);
        this.memoiser.set(object, id("ref"), n);
      },
      get() {
        return this.memoiser.get(object);
      },
      set(p, rhs) {
        return { receiver: this.memoiser.get(object) ?? object, rhs };
      },
    });
    const parent = { type: "AssignmentExpression", operator, right: value };
    state.handle({
      node: { type: "MemberExpression", object, property },
      parent,
      key: "left",
      parentPath: {
        replaceWith(node) {
          out = node;
        },
      },
    });
    if (operator === "=") {
      assert.deepEqual(seen, []);
      assert.equal(out.rhs, value);
    } else if (operator === "+=") {
      assert.deepEqual(seen, [2]);
      assert.equal(out.receiver.right, object);
      assert.equal(out.rhs.type, "BinaryExpression");
    } else {
      assert.deepEqual(seen, [1]);
      assert.equal(out.left.right, object);
      assert.equal(out.right.rhs, value);
    }
  }
});
test("a transparent TypeScript wrapper keeps the callee context", () => {
  let out;
  const args = [id("a")],
    call = { type: "CallExpression", arguments: args };
  const parent = { type: "TSNonNullExpression" };
  const path = {
    node: { type: "MemberExpression" },
    parent,
    parentPath: {
      parent: call,
      key: "callee",
      parentPath: {
        replaceWith(n) {
          out = n;
        },
      },
    },
  };
  const state = attach({
    call(p, list) {
      assert.equal(p, path);
      assert.equal(list, args);
      return id("result");
    },
  });
  state.handle(path);
  assert.deepEqual(out, id("result"));
});
