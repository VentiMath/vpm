"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const data = require("vbabel-compat-data"),
  plugins = require("vbabel-compat-data/plugins");
test("plugin support rows retain independent identities", () => {
  assert.equal(Object.keys(plugins).length, 63);
  assert.equal(new Set(Object.values(plugins)).size, 63);
  const a = plugins["transform-optional-chaining"],
    b = plugins["proposal-optional-chaining"];
  assert.deepEqual(a, b);
  assert.equal(a.chrome, "91");
  assert.notEqual(a, b);
});
test("module thresholds retain dotted versions and browser aliases", () => {
  const row = data.nativeModules["es6.module"];
  assert.equal(row.node, "13.2.0");
  assert.equal(row.ios_saf, "10.3");
  assert.equal(row.and_chr, row.chrome);
});
test("ESM, CommonJS and subpaths read the same data", async () => {
  const api = await import("vbabel-compat-data");
  assert.equal(api.plugins, data.plugins);
  assert.equal((await import("vbabel-compat-data/plugins")).default, plugins);
  assert.equal(
    (await import("vbabel-compat-data/native-modules")).default,
    api.nativeModules,
  );
});
