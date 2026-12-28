"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const name = "vbabel-preset-typescript",
  create = require(name).default;
const api = Object.freeze({
  version: "7.29.0",
  assertVersion(n) {
    assert.equal(n, 7);
  },
});
test("both entry points select the same Babel preset", async () => {
  assert.equal((await import(name)).default, create);
  assert.throws(() => create({ version: "6.26.0" }), {
    code: "BABEL_VERSION_UNSUPPORTED",
  });
});
test("file modes and their option objects stay independent", () => {
  const rules = create(
    api,
    Object.freeze({ jsxPragma: "h", onlyRemoveTypeImports: true }),
  ).overrides;
  const matching = (file) => rules.filter((r) => r.test.test(file));
  for (const ext of ["ts", "tsx", "mts", "cts", "d.ts"]) {
    const found = matching("source." + ext);
    assert.equal(found.length, 1);
    const rule = found[0],
      options = rule.plugins.at(-1)[1];
    assert.equal(options.isTSX, ext === "tsx");
    assert.equal(
      options.disallowAmbiguousJSXLike,
      ext === "mts" || ext === "cts",
    );
    assert.equal(options.onlyRemoveTypeImports, true);
    assert.equal(options.jsxPragma, "h");
    if (ext === "cts") assert.equal(rule.plugins[0][1].allowTopLevelThis, true);
  }
  for (const file of ["x.js", "lib.ts.map", "xts", "a.jsx"])
    assert.equal(matching(file).length, 0);
  assert.equal(new Set(rules.map((r) => r.plugins.at(-1)[1])).size, 4);
});
test("extension overrides and invalid combinations", () => {
  for (const flag of ["allExtensions", "ignoreExtensions"]) {
    const rules = create(api, { [flag]: true }).overrides;
    assert.equal(rules.length, 1);
    assert.equal(rules[0].test, undefined);
  }
  for (const flag of ["isTSX", "disallowAmbiguousJSXLike"]) {
    assert.throws(
      () => create(api, { [flag]: true }),
      /requires allExtensions/,
    );
  }
  for (const flag of [
    "allExtensions",
    "ignoreExtensions",
    "isTSX",
    "optimizeConstEnums",
    "disallowAmbiguousJSXLike",
    "rewriteImportExtensions",
  ])
    assert.throws(() => create(api, { [flag]: 1 }), /boolean/);
  assert.throws(() => create(api, { jsxPragmaFrag: true }), /string/);
});
