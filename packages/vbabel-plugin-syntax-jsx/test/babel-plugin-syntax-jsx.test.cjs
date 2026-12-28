"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const mod = require("vbabel-plugin-syntax-jsx");
const api = Object.freeze({
  version: "7.29.0",
  assertVersion(range) {
    assert.equal(range, "^7.0.0-0 || ^8.0.0-0");
  },
});
test("Babel sees the plugin through the CommonJS and ESM entries", async () => {
  const esm = await import("vbabel-plugin-syntax-jsx");
  assert.equal(mod.__esModule, true);
  assert.equal(esm.default, mod.default);
  const plugin = esm.default(api);
  assert.equal(plugin.name, "syntax-jsx");
  assert.deepEqual(Object.keys(plugin).sort(), ["manipulateOptions", "name"]);
  assert.notEqual(plugin, mod.default(api));
});
test("adds JSX once while retaining unrelated entries, options and list identity", () => {
  const first = Object.freeze([
    "decorators",
    Object.freeze({ decoratorsBeforeExport: false }),
  ]);
  const plugins = [first, "flow", "jsxSomething"],
    parser = { plugins };
  const { manipulateOptions } = mod.default(api, {});
  for (let i = 0; i < 8; i++)
    assert.equal(manipulateOptions({}, parser), undefined);
  assert.equal(parser.plugins, plugins);
  assert.equal(plugins[0], first);
  assert.deepEqual(plugins, [first, "flow", "jsxSomething", "jsx"]);
});
test("existing JSX and TypeScript settings accept a read-only list", () => {
  for (const mode of ["jsx", "typescript"]) {
    for (const flag of [mode, Object.freeze([mode, { dts: true }])]) {
      const plugins = Object.freeze([
        "asyncGenerators",
        flag,
        "classProperties",
      ]);
      mod.default(api).manipulateOptions({}, Object.freeze({ plugins }));
      assert.equal(plugins[1], flag);
    }
  }
});
test("version failures propagate and no parser state leaks across calls", () => {
  const failure = Error("unsupported core");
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
  const plugin = mod.default(api);
  for (const plugins of [[], ["typescript"], []]) {
    plugin.manipulateOptions({}, { plugins });
    assert.equal(plugins.length, 1);
  }
});
