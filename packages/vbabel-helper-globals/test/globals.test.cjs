"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { isBuiltin, isBrowserUpper } = require("vbabel-helper-globals");
test("identifiers are exact and case sensitive", () => {
  for (const x of [
    "undefined",
    "globalThis",
    "Array",
    "NaN",
    "Iterator",
    "BigInt64Array",
  ])
    assert.equal(isBuiltin(x), true);
  for (const x of [
    "constructor",
    "__proto__",
    "Array ",
    "Document",
    "process",
    "promise",
    "array",
    "window",
  ])
    assert.equal(isBuiltin(x), false);
  assert.equal(isBrowserUpper("Document"), true);
  assert.equal(isBrowserUpper("document"), false);
});
test("read lists from subpaths in both module formats", async () => {
  const api = await import("vbabel-helper-globals");
  for (const stem of ["builtin-lower", "builtin-upper", "browser-upper"]) {
    const spec = "vbabel-helper-globals/data/" + stem + ".json";
    const names = require(spec);
    assert.deepEqual(
      (await import(spec, { with: { type: "json" } })).default,
      names,
    );
    assert.equal(new Set(names).size, names.length);
    assert.ok(
      names.every(
        stem === "browser-upper" ? api.isBrowserUpper : api.isBuiltin,
      ),
    );
  }
});
