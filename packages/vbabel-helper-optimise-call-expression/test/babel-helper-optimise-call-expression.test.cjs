"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vbabel-helper-optimise-call-expression");
const make = api.default;
const id = (name) => Object.freeze({ type: "Identifier", name });
const spread = (name) =>
  Object.freeze({ type: "SpreadElement", argument: id(name) });
const target = id("target"),
  receiver = Object.freeze({ type: "ThisExpression" });
test("both module systems expose the four-argument helper", async () => {
  const esm = await import("vbabel-helper-optimise-call-expression");
  assert.equal(esm.default, make);
  assert.equal(api.__esModule, true);
  assert.equal(make.length, 4);
});
test("the output owns its new nodes and keeps every expression in source order", () => {
  const args = Object.freeze([id("a"), spread("rest"), id("b")]);
  const a = make(target, receiver, args),
    b = make(target, receiver, args);
  assert.equal(a.type, "CallExpression");
  assert.equal(a.callee.object, target);
  assert.equal(a.callee.computed, false);
  assert.equal(a.callee.optional, null);
  assert.equal(a.callee.property.name, "call");
  assert.notEqual(a.callee.property, b.callee.property);
  assert.notEqual(a.arguments, b.arguments);
  assert.equal(a.arguments[0], receiver);
  args.forEach((arg, i) => assert.equal(a.arguments[i + 1], arg));
});
test("only a sole spread of arguments uses apply", () => {
  const forward = spread("arguments");
  for (const optional of [false, true]) {
    const out = make(target, receiver, [forward], optional);
    assert.equal(out.callee.property.name, "apply");
    assert.equal(out.arguments[1], forward.argument);
    for (const args of [
      [],
      [spread("args")],
      [forward, id("last")],
      [id("first"), forward],
      [id("arguments")],
      [
        {
          type: "SpreadElement",
          argument: { type: "StringLiteral", value: "arguments" },
        },
      ],
    ]) {
      const result = make(target, receiver, args, optional);
      assert.equal(result.callee.property.name, "call");
      assert.deepEqual(result.arguments, [receiver, ...args]);
    }
  }
});
test("optional calls short-circuit the target, not its call method", () => {
  const a = make(target, receiver, [], true);
  assert.equal(a.type, "OptionalCallExpression");
  assert.equal(a.optional, false);
  assert.equal(a.callee.type, "OptionalMemberExpression");
  assert.equal(a.callee.optional, true);
});
test("missing expressions or an invalid argument list are rejected", () => {
  for (const input of [
    [null, receiver, []],
    [target, undefined, []],
    [target, receiver, {}],
    [target, receiver, [null]],
  ])
    assert.throws(() => make(...input), TypeError);
});
