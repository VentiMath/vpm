"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vbabel-helper-module-imports");
function program(sourceType = "module") {
  const body = [],
    node = { type: "Program", body, sourceType };
  let i = 0;
  return {
    node,
    scope: {
      generateUidIdentifier: () => ({ type: "Identifier", name: "_id" + ++i }),
    },
    unshiftContainer(_, nodes) {
      body.unshift(...nodes);
    },
    pushContainer(_, nodes) {
      body.push(...nodes);
    },
  };
}
test("both entry points expose the same injection functions", async () => {
  const esm = await import("vbabel-helper-module-imports");
  for (const name of Object.keys(api)) assert.equal(esm[name], api[name]);
  assert.equal(api.isModule(program()), true);
  assert.equal(api.isModule(program("script")), false);
});
test("an injector accepts a nested path and keeps source and directives", () => {
  const p = program(),
    nested = {
      node: { type: "BlockStatement" },
      scope: {
        getProgramParent() {
          return { path: p };
        },
      },
    };
  const imports = new api.ImportInjector(nested, "pkg", { blockHoist: 6 });
  const name = imports.addNamed("item");
  const first = imports.addDefault();
  assert.equal(imports.addSideEffect(), null);
  const [stmt] = p.node.body;
  assert.equal(stmt._blockHoist, 6);
  assert.equal(stmt.source.value, "pkg");
  assert.deepEqual(
    stmt.specifiers.map((s) => s.local),
    [first, name],
  );
  assert.notEqual(stmt.specifiers[1].local, name);
  imports.addNamespace();
  assert.equal(p.node.body.length, 2);
});
test("a named import with punctuation uses a literal", () => {
  const p = program();
  api.addNamed(p, "x-y", "lib");
  assert.equal(p.node.body[0].specifiers[0].imported.value, "x-y");
});
test("invalid module modes fail before insertion", () => {
  const p = program("script");
  for (const opts of [
    { importedType: "es6" },
    { importPosition: "after" },
    { importedInterop: "uncompiled", ensureLiveReference: true },
    { importedInterop: "other" },
  ])
    assert.throws(() => api.addDefault(p, "x", opts));
  assert.equal(p.node.body.length, 0);
});
