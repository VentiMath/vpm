"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vbabel-helper-create-class-features-plugin");
const {
  FEATURES,
  createClassFeaturePlugin,
  enableFeature,
  injectInitialization,
  buildCheckInRHS,
} = api;
test("ESM and CommonJS expose the same factory and helpers", async () => {
  const esm = await import("vbabel-helper-create-class-features-plugin");
  for (const key of Object.keys(api)) assert.equal(esm[key], api[key]);
});
test("feature modes agree within one compilation and stay local to its file", () => {
  const file = new Map();
  enableFeature(file, FEATURES.fields, true);
  assert.throws(
    () => enableFeature(file, FEATURES.privateMethods, false),
    /loose/,
  );
  enableFeature(file, FEATURES.privateMethods, true);
  const other = new Map();
  enableFeature(other, FEATURES.fields, false);
  assert.equal(file.get("@babel/plugin-class-features/featuresKey"), 6);
  assert.equal(other.get("@babel/plugin-class-features/featuresKey"), 2);
});
test("class visitors share one pass and start fresh in a new file", () => {
  let runs = 0;
  const path = {
    node: { type: "ClassDeclaration" },
    get() {
      runs++;
      return [];
    },
  };
  const file = new Map();
  for (const feature of [FEATURES.fields, FEATURES.privateMethods]) {
    const p = createClassFeaturePlugin({
      name: "fixture",
      feature,
      api: { types: {} },
    });
    p.pre(file);
    p.visitor.Class(path, { file });
  }
  assert.equal(runs, 1);
  const fresh = new Map();
  const p = createClassFeaturePlugin({
    name: "new",
    api: { types: {} },
    feature: FEATURES.fields,
  });
  p.pre(fresh);
  p.visitor.Class(path, { file: fresh });
  assert.equal(runs, 2);
});
test("keeps unsupported lowering explicit", () => {
  assert.throws(
    () =>
      createClassFeaturePlugin({
        api: { types: {} },
        feature: FEATURES.decorators,
      }),
    /feature/,
  );
  assert.throws(
    () =>
      createClassFeaturePlugin({
        api: { types: {}, assumption: (k) => k === "privateFieldsAsSymbols" },
        feature: FEATURES.fields,
      }),
    /Symbol/,
  );
});
test("the private-in guard checks exactly the supplied value when a helper exists", () => {
  const rhs = { type: "CallExpression" },
    file = {
      availableHelper: () => true,
      addHelper: (name) => ({ type: "Identifier", name }),
    };
  assert.equal(buildCheckInRHS(rhs, file, true), rhs);
  assert.equal(
    buildCheckInRHS(rhs, { ...file, availableHelper: () => false }),
    rhs,
  );
  const wrapped = buildCheckInRHS(rhs, file, false);
  assert.equal(wrapped.callee.name, "checkInRHS");
  assert.equal(wrapped.arguments[0], rhs);
});
test("an empty initializer list leaves the class alone", () =>
  injectInitialization({}, null, []));
