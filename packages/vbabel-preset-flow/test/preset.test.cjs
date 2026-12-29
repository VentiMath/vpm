"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const flow = require("vbabel-preset-flow").default;
const strip = require("vbabel-plugin-transform-flow-strip-types").default;
const api = {
  version: "7.29.0",
  assertVersion(n) {
    assert.equal(n, 7);
  },
};
test("CommonJS and ESM load the same preset", async () => {
  assert.equal((await import("vbabel-preset-flow")).default, flow);
  assert.deepEqual(flow(api).plugins, [
    [strip, { all: undefined, allowDeclareFields: undefined }],
  ]);
});
test("options stay local to a single transform", () => {
  const options = Object.freeze({
    all: false,
    allowDeclareFields: true,
    filename: "input.js",
  });
  const one = flow(api, options);
  one.plugins[0][1].all = true;
  assert.deepEqual(flow(api, options).plugins, [
    [strip, { all: false, allowDeclareFields: true }],
  ]);
});
test("filename gate is opt-in and applies only to ts and tsx", () => {
  const rule = flow(api, { ignoreExtensions: false }).overrides[0];
  for (const f of ["file.ts", "view.tsx", "file.d.ts"])
    assert.equal(rule.test(f), false);
  for (const f of [
    undefined,
    "file.js",
    "file.TSX",
    "file.mts",
    "file.cts",
    "types.ts.js",
  ])
    assert.equal(rule.test(f), true);
  assert.equal(rule.plugins[0][0], strip);
});
test("optional Hermes integration only references the host plugin on request", () => {
  const p = flow(api, { experimental_useHermesParser: true });
  assert.equal(p.plugins[0], "babel-plugin-syntax-hermes-parser");
  assert.equal(p.plugins[1][0], strip);
});
test("does not read unrelated compiler API properties and retains version errors", () => {
  const host = {
    ...api,
    get assumption() {
      throw Error("unused");
    },
  };
  assert.equal(flow(host, null).plugins[0][0], strip);
  assert.throws(() => flow({ version: "6" }), {
    code: "BABEL_VERSION_UNSUPPORTED",
  });
});
