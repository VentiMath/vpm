"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const m = require("vbabel-helper-module-transforms");
test("ESM and CommonJS expose the helper interface", async () => {
  const esm = await import("vbabel-helper-module-transforms");
  for (const key of Object.keys(m)) assert.equal(esm[key], m[key]);
  assert.equal(Object.keys(m).length, 11);
});
test("module identifiers respect explicit overrides and file extension boundaries", () => {
  const file = { filename: "/src/page.test.ts", sourceRoot: "/src" };
  assert.equal(m.getModuleName(file, {}), null);
  assert.equal(m.getModuleName(file, { moduleId: "page" }), "page");
  assert.equal(
    m.getModuleName(file, { moduleId: "page", moduleIds: false }),
    null,
  );
  assert.equal(
    m.getModuleName(file, {
      moduleRoot: "ui",
      moduleIds: true,
      getModuleId: (n) => "app/" + n,
    }),
    "app/ui/page.test",
  );
  assert.equal(
    m.getModuleName({ filename: "ui\\page.js" }, { moduleIds: true }),
    "ui/page",
  );
});
test("namespace imports and re-exports are dependencies even without local names", () => {
  for (const name of [
    "imports",
    "importsNamespace",
    "reexports",
    "reexportNamespace",
    "reexportAll",
  ]) {
    const item = {
      imports: new Map(),
      importsNamespace: new Set(),
      reexports: new Map(),
      reexportNamespace: new Set(),
      reexportAll: null,
    };
    assert(m.isSideEffectImport(item));
    if (name === "reexportAll") item[name] = {};
    else if (item[name] instanceof Set) item[name].add("x");
    else item[name].set("n", "x");
    assert(!m.isSideEffectImport(item));
  }
});
test("wrap only module modes that require an interop helper", () => {
  const load = { type: "Identifier", name: "load" };
  const path = { hub: { addHelper: (name) => ({ type: "Identifier", name }) } };
  for (const mode of ["none", "node-default"])
    assert.equal(m.wrapInterop(path, load, mode), null);
  const value = m.wrapInterop(path, load, "node-namespace");
  assert.equal(value.callee.name, "interopRequireWildcard");
  assert.equal(value.arguments[0], load);
  assert.equal(value.arguments[1].value, true);
  assert.throws(() => m.wrapInterop(path, load, "bad"));
});
test("dynamic specifiers and header priorities retain identity", () => {
  const source = { type: "StringLiteral", value: "component" };
  for (const node of [
    { type: "ImportExpression", source },
    { type: "CallExpression", arguments: [source] },
  ]) {
    assert.equal(m.getDynamicImportSource(node), source);
    assert.equal(
      m.buildDynamicImport(node, false, false, (n) => n),
      source,
    );
  }
  const headers = [{}, { _blockHoist: 1 }];
  m.ensureStatementsHoisted(headers);
  assert.deepEqual(
    headers.map((n) => n._blockHoist),
    [3, 3],
  );
});
