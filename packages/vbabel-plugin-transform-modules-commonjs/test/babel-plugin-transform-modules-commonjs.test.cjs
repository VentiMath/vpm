"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const entry = require("vbabel-plugin-transform-modules-commonjs");
const api = Object.freeze({
  version: "7.29.0",
  types: {},
  assertVersion(n) {
    assert.equal(n, 7);
  },
});
test("ESM and require share the plugin and hook registry", async () => {
  const esm = await import("vbabel-plugin-transform-modules-commonjs");
  assert.equal(entry.__esModule, true);
  assert.equal(esm.default, entry.default);
  assert.equal(esm.defineCommonJSHook, entry.defineCommonJSHook);
});
test("TypeScript and dynamic import plugins see the CommonJS mode before visitors", () => {
  const p = entry.default(api);
  const file = new Map();
  p.pre(file);
  assert.equal(p.name, "transform-modules-commonjs");
  assert.equal(file.get("@babel/plugin-transform-modules-*"), "commonjs");
  for (const v of [
    p.visitor.Program.exit,
    p.visitor.ImportExpression,
    p.visitor.CallExpression,
  ])
    assert.equal(typeof v, "function");
});
test("script programs and unmarked dynamic imports pass through", () => {
  const visitor = entry.default(api).visitor;
  const program = { node: Object.freeze({ sourceType: "script" }) };
  visitor.Program.exit(program, { file: new Map() });
  visitor.CallExpression(
    { node: { callee: { type: "Import" } } },
    { file: new Map() },
  );
  visitor.ImportExpression(
    { node: { type: "ImportExpression" } },
    { file: new Map() },
  );
});
test("validates the module and loader policies before generating code", () => {
  for (const lazy of [true, false, ["lib"], () => false])
    entry.default(api, Object.freeze({ lazy }));
  for (const lazy of [null, 0, [7], "all"])
    assert.throws(() => entry.default(api, { lazy }), /lazy/);
  assert.throws(
    () => entry.default(api, { importInterop: "always" }),
    /importInterop/,
  );
});
