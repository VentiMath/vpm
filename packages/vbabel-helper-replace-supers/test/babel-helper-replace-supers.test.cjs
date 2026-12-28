"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vbabel-helper-replace-supers");
const id = (name) => ({ type: "Identifier", name });
function setup(node, opts = {}) {
  return new api.default({
    file: { addHelper: id },
    methodPath: { node },
    objectRef: id("View"),
    ...opts,
  });
}
test("ESM and CJS use the same class and visitor utilities", async () => {
  const mod = await import("vbabel-helper-replace-supers");
  for (const name of ["default", "skipAllButComputedKey", "environmentVisitor"])
    assert.equal(mod[name], api[name]);
});
test("object refs are lazy and independent of source tree nodes", () => {
  const key = id("prototype"),
    objectRef = { type: "MemberExpression", object: id("View"), property: key };
  let hits = 0;
  const x = setup(
    { type: "ClassPrivateMethod" },
    {
      objectRef: undefined,
      getObjectRef() {
        hits++;
        return objectRef;
      },
    },
  );
  assert(x.isPrivateMethod);
  assert.equal(hits, 0);
  const copy = x.getObjectRef();
  assert.deepEqual(copy, objectRef);
  assert.notEqual(copy.property, key);
  copy.property.name = "changed";
  assert.equal(x.getObjectRef().property.name, "prototype");
  assert.equal(hits, 2);
  assert.equal(x.getSuperRef(), undefined);
});
test("static, object, instance, and derived constructor contexts are distinct", () => {
  for (const node of [
    { type: "StaticBlock" },
    { type: "ObjectMethod" },
    { type: "ClassProperty", static: true },
  ])
    assert(setup(node).isStatic);
  const node = { type: "ClassMethod", kind: "constructor" };
  assert.equal(setup(node).isDerivedConstructor, false);
  const x = setup(node, {
    superRef: id("Base"),
    isLoose: true,
    constantSuper: false,
  });
  assert(x.isDerivedConstructor);
  assert(!x.isStatic);
  assert.equal(x.constantSuper, false);
  assert.deepEqual(x.getSuperRef(), id("Base"));
});
test("nested method keys stay in the outer lexical environment", () => {
  const log = [],
    p = {
      node: { computed: true },
      get: (key) => key,
      requeue: (key) => log.push(key),
      skip() {
        log.push("skip");
      },
    };
  api.skipAllButComputedKey(p);
  assert.deepEqual(log, ["skip", "key"]);
  log.length = 0;
  api.environmentVisitor.FunctionParent({
    ...p,
    isArrowFunctionExpression: () => true,
  });
  api.environmentVisitor.Property({ ...p, isObjectProperty: () => true });
  assert.deepEqual(log, []);
});
test("a class without extends never asks for a nonexistent superclass", () => {
  const x = setup(
    { type: "ClassProperty", static: true },
    {
      constantSuper: true,
      getSuperRef() {
        throw Error("unexpected super lookup");
      },
    },
  );
  const root = x.methodPath;
  root.parentPath = {
    parentPath: { node: { type: "ClassDeclaration", superClass: null } },
  };
  let read;
  root.traverse = (visitor, state) => {
    const member = {
      node: {
        type: "MemberExpression",
        object: { type: "Super" },
        property: id("name"),
      },
      key: "expression",
      parent: { type: "ExpressionStatement" },
      parentPath: {},
      replaceWith(v) {
        read = v;
      },
      isMemberExpression() {
        return true;
      },
    };
    visitor.Super.call(state, { key: "object", parentPath: member });
  };
  x.replace();
  assert.equal(read.object.object.name, "Function");
  assert.equal(read.object.property.name, "prototype");
});
