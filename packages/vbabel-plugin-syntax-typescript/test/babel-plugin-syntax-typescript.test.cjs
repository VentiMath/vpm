"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const mod = require("vbabel-plugin-syntax-typescript");
const api = Object.freeze({
  version: "7.29.0",
  assertVersion(range) {
    assert.equal(range, "^7.0.0-0 || ^8.0.0-0");
  },
});
const defaults = ["objectRestSpread", "classProperties"];
const tuple = (dts, disallowAmbiguousJSXLike) => [
  "typescript",
  { disallowAmbiguousJSXLike, dts },
];
function apply(plugins, options) {
  const parser = { plugins };
  const result = mod.default(api, options).manipulateOptions({}, parser);
  assert.equal(result, undefined);
  assert.equal(parser.plugins, plugins);
  return plugins;
}
test("Babel receives the default syntax plugin from both module formats", async () => {
  const esm = await import("vbabel-plugin-syntax-typescript");
  assert.equal(esm.default, mod.default);
  assert.equal(mod.__esModule, true);
  assert.equal(esm.default(api).name, "syntax-typescript");
  assert.deepEqual(apply([]), [...defaults, tuple()]);
  const failure = new Error("version check");
  assert.throws(
    () =>
      mod.default({
        ...api,
        assertVersion() {
          throw failure;
        },
      }),
    (e) => e === failure,
  );
});
test("TS and TSX replace all JSX and Flow modes but retain unrelated entries", () => {
  const decorator = Object.freeze([
    "decorators",
    Object.freeze({ decoratorsBeforeExport: false }),
  ]);
  for (const isTSX of [false, true]) {
    const list = [
      "flow",
      decorator,
      "jsx",
      ["flow", { all: true }],
      "flowComments",
      ["jsx", {}],
    ];
    apply(list, { isTSX });
    assert.deepEqual(list, [
      decorator,
      "flowComments",
      ...defaults,
      ...(isTSX ? ["jsx"] : []),
      tuple(),
    ]);
    assert.equal(list[0], decorator);
  }
});
test("explicit options win even with frozen, conflicting TypeScript entries", () => {
  const props = Object.freeze({
    dts: true,
    disallowAmbiguousJSXLike: false,
    custom: 7,
  });
  const first = Object.freeze(["typescript", props]);
  const result = apply([first, "flow", tuple(true, false)], {
    dts: false,
    disallowAmbiguousJSXLike: true,
  });
  assert.deepEqual(result, [
    ...defaults,
    ["typescript", { custom: 7, dts: false, disallowAmbiguousJSXLike: true }],
  ]);
  assert.notEqual(result.at(-1)[1], props);
});
test("omitted options keep the parser's first effective TypeScript values", () => {
  assert.deepEqual(apply([tuple(true, true), tuple(false, false)]), [
    ...defaults,
    tuple(true, true),
  ]);
  assert.deepEqual(apply(["typescript", tuple(true, true)]), [
    ...defaults,
    tuple(),
  ]);
});
test("repeated setup preserves order and one copy of each required flag", () => {
  const fields = ["classProperties", {}];
  const list = [
    fields,
    "jsx",
    ...defaults,
    "jsx",
    "objectRestSpread",
    "asyncGenerators",
  ];
  for (let i = 0; i < 4; i++) {
    apply(list, { isTSX: true, dts: false });
    assert.deepEqual(list, [
      fields,
      "objectRestSpread",
      "asyncGenerators",
      "jsx",
      tuple(false),
    ]);
    assert.equal(list[0], fields);
  }
});
test("the factory captures options and isolates grammar settings between files", () => {
  const options = { isTSX: true, dts: true };
  const plugin = mod.default(api, options);
  options.isTSX = false;
  const a = { plugins: [] },
    b = { plugins: [] };
  plugin.manipulateOptions({}, a);
  a.plugins.at(-1)[1].dts = false;
  plugin.manipulateOptions({}, b);
  assert.deepEqual(b.plugins, [...defaults, "jsx", tuple(true)]);
});
