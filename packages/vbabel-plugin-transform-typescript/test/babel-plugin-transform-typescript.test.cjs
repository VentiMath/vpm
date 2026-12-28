"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const name = "vbabel-plugin-transform-typescript";
const create = require(name).default;
const host = Object.freeze({
  version: "7.29.7",
  types: {},
  assertVersion(n) {
    assert.ok(n === 7 || typeof n === "string");
  },
});
test("CJS and ESM register the same Babel transform", async () => {
  assert.equal((await import(name)).default, create);
  assert.equal(create(host).name, "transform-typescript");
  assert.throws(() => create({ types: {}, version: "6.0.0" }), {
    code: "BABEL_VERSION_UNSUPPORTED",
  });
});
test("the inherited VPM parser respects TSX and disallows ambiguous module syntax", () => {
  const { inherits } = create(host);
  const parser = { plugins: ["jsx", "typescript"] };
  inherits(host, {
    isTSX: false,
    disallowAmbiguousJSXLike: true,
  }).manipulateOptions({}, parser);
  assert.ok(!parser.plugins.includes("jsx"));
  assert.equal(
    parser.plugins.find((x) => x[0] === "typescript")[1]
      .disallowAmbiguousJSXLike,
    true,
  );
  inherits(host, { isTSX: true }).manipulateOptions({}, parser);
  assert.ok(parser.plugins.includes("jsx"));
});
test("type erasure leaves optional chaining and runtime values intact", () => {
  const { visitor } = create(host);
  const call = {
    type: "OptionalCallExpression",
    optional: true,
    typeParameters: {},
    arguments: [],
  };
  visitor[
    "CallExpression|OptionalCallExpression|NewExpression|TaggedTemplateExpression|JSXOpeningElement"
  ]({ node: call });
  assert.equal(call.optional, true);
  assert.equal(call.typeParameters, null);
  const param = { name: "row", typeAnnotation: {}, optional: true };
  visitor["Identifier|RestElement|ObjectPattern|ArrayPattern"]({ node: param });
  assert.deepEqual(param, {
    name: "row",
    typeAnnotation: null,
    optional: null,
  });
});
