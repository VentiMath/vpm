"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const factory = require("vbabel-plugin-syntax-flow").default;
function configure(flags, opts) {
  const api = {
    version: "7.29.0",
    assertVersion(range) {
      assert.equal(range, "^7.0.0-0 || ^8.0.0-0");
    },
  };
  const plugin = factory(api, opts);
  assert.equal(plugin.name, "syntax-flow");
  const parser = { plugins: flags };
  plugin.manipulateOptions({}, parser);
  assert.equal(parser.plugins, flags);
  return flags;
}
test("ESM and CommonJS expose the same factory", async () =>
  assert.equal((await import("vbabel-plugin-syntax-flow")).default, factory));
test("installs Flow alongside JSX and unrelated parser flags", () => {
  const flags = ["jsx", ["decorators", { decoratorsBeforeExport: true }]];
  const options = { all: true, enums: false };
  assert.deepEqual(configure([...flags], options), [
    ...flags,
    ["flow", options],
  ]);
  assert.deepEqual(configure([], null), [
    ["flow", { all: undefined, enums: undefined }],
  ]);
});
test("both TypeScript forms take precedence regardless of position", () => {
  for (const ts of ["typescript", ["typescript", { dts: true }]]) {
    assert.deepEqual(configure(["flow", "jsx", ts, ["flow", {}]]), ["jsx", ts]);
    assert.deepEqual(configure([ts, "jsx"]), [ts, "jsx"]);
  }
});
test("repeated application preserves the first options and explicit false", () => {
  const saved = Object.freeze({ all: true, enums: true, extra: 1 });
  const flags = [
    Object.freeze(["flow", saved]),
    "jsx",
    "flow",
    ["flow", { extra: 2 }],
  ];
  for (let i = 0; i < 4; i++) configure(flags, { all: false });
  assert.deepEqual(flags, [
    ["flow", { all: false, enums: true, extra: 1 }],
    "jsx",
  ]);
  assert.equal(saved.all, true);
});
test("invalid all values fail before parser configuration", () => {
  for (const all of ["false", null, 1, {}])
    assert.throws(() => configure([], { all }), /\.all must be a boolean/);
});
