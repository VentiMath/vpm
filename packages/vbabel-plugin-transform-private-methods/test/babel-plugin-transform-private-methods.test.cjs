"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const name = "vbabel-plugin-transform-private-methods";
const create = require(name).default;
const host = {
  version: "7.29.7",
  types: {},
  assertVersion(n) {
    assert.equal(n, 7);
  },
};
test("both entry points validate the host", async () => {
  assert.equal((await import(name)).default, create);
  assert.equal(create(host).name, "transform-private-methods");
  assert.throws(() => create({ types: {}, version: "6.26.0" }), {
    code: "BABEL_VERSION_UNSUPPORTED",
  });
});
test("activate private method syntax without duplicating configured parser entries", () => {
  const plugin = create(host);
  const opt = Object.freeze(["classPrivateMethods", Object.freeze({})]);
  for (const plugins of [[], ["typescript"], [opt], ["classPrivateMethods"]]) {
    const original = plugins.slice();
    for (let i = 0; i < 2; i++) plugin.manipulateOptions({}, { plugins });
    if (!original.some((x) => x === opt || x === "classPrivateMethods"))
      original.push("classPrivateMethods");
    assert.deepEqual(plugins, original);
  }
});
test("private method registration joins only compatible class field passes", () => {
  for (const loose of [false, true]) {
    const file = new Map(),
      key = "@babel/plugin-class-features/";
    file.set(key + "featuresKey", 2);
    file.set(key + "looseKey", loose ? 2 : 0);
    assert.throws(
      () => create(host, { loose: !loose }).pre(file),
      /same loose mode/,
    );
    create(host, { loose }).pre(file);
    assert.equal(file.get(key + "featuresKey"), 6);
    assert.equal(file.get(key + "looseKey"), loose ? 6 : 0);
  }
});
