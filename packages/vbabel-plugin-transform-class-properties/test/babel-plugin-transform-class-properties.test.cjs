"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const name = "vbabel-plugin-transform-class-properties";
const create = require(name).default;
const api = Object.freeze({
  version: "7.29.7",
  types: {},
  assertVersion(n) {
    assert.equal(n, 7);
  },
});
test("Babel 7 entry works through both module systems", async () => {
  assert.equal((await import(name)).default, create);
  const p = create(api, null);
  assert.equal(p.name, "transform-class-properties");
  assert.equal(typeof p.visitor.Class, "function");
  assert.throws(() => create({ version: "6.26.0", types: {} }), {
    code: "BABEL_VERSION_UNSUPPORTED",
  });
});
test("repeated setup respects both strings and configured parser entries", () => {
  const p = create(api);
  const names = ["classProperties", "classPrivateProperties"];
  for (const initial of [
    [],
    ["typescript"],
    [names[1]],
    [Object.freeze([names[0], Object.freeze({})])],
    names,
  ]) {
    const parser = { plugins: [...initial] };
    const ref = parser.plugins;
    p.manipulateOptions({}, parser);
    p.manipulateOptions({}, parser);
    assert.equal(parser.plugins, ref);
    initial.forEach((item, i) => assert.equal(item, ref[i]));
    assert.deepEqual(
      ref
        .map((x) => (Array.isArray(x) ? x[0] : x))
        .filter((x) => names.includes(x))
        .sort(),
      [...names].sort(),
    );
  }
});
test("Babel file state shares flags with private methods and isolates loose mode", () => {
  const a = new Map(),
    b = new Map();
  const prefix = "@babel/plugin-class-features/";
  a.set(prefix + "featuresKey", 4);
  a.set(prefix + "looseKey", 4);
  create(api, { loose: true }).pre(a);
  create(api).pre(b);
  assert.equal(a.get(prefix + "featuresKey"), 6);
  assert.equal(a.get(prefix + "looseKey"), 6);
  assert.equal(b.get(prefix + "featuresKey"), 2);
  assert.equal(b.get(prefix + "looseKey"), 0);
  assert.throws(() => create(api).pre(a), /same loose mode/);
});
