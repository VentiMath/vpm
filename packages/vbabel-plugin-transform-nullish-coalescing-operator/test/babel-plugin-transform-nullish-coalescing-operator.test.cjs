"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const entry = require("vbabel-plugin-transform-nullish-coalescing-operator");
const api = Object.freeze({
  version: "7.29.0",
  types: {},
  assertVersion(range) {
    assert.match(range, /7\.0\.0/);
  },
});
test("Babel receives the same default plugin from ESM and CommonJS", async () => {
  const { default: plugin } =
    await import("vbabel-plugin-transform-nullish-coalescing-operator");
  assert.equal(entry.__esModule, true);
  assert.equal(plugin, entry.default);
  const transform = plugin(api);
  assert.equal(transform.name, "transform-nullish-coalescing-operator");
  assert.equal(typeof transform.visitor["LogicalExpression"], "function");
});
test("parser flags are enabled once with existing tuples and modes preserved", () => {
  const plugin = entry.default(api, {});
  const item = Object.freeze(["nullishCoalescingOperator", Object.freeze({})]);
  for (const seed of [[], ["nullishCoalescingOperator"], [item]]) {
    const plugins = ["typescript", ...seed];
    for (let i = 0; i < 3; i++) plugin.manipulateOptions({}, { plugins });
    assert.deepEqual(plugins, [
      "typescript",
      seed[0] ?? "nullishCoalescingOperator",
    ]);
    if (seed.length) assert.equal(plugins[1], seed[0]);
  }
});
test("read file assumptions independently and respect the host version check", () => {
  const calls = [];
  for (const v of [true, false, undefined])
    entry.default(
      {
        ...api,
        assumption(key) {
          calls.push(key);
          return v;
        },
      },
      { loose: true },
    );
  assert.deepEqual(calls, Array(3).fill("noDocumentAll"));
  const fail = Error("unsupported");
  assert.throws(
    () =>
      entry.default({
        ...api,
        assertVersion() {
          throw fail;
        },
      }),
    (err) => err === fail,
  );
});
