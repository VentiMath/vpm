"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { styleq } = require(process.env.STYLEQ_ENTRY || "../index.cjs");
test("classes resolve by slot in order, with independent source labels", () => {
  const base = { $$css: "base", color: "a", padding: "b", background: "a" };
  const accent = { $$css: "accent", color: "c", padding: null };
  assert.deepEqual(styleq(false, [base, [null, accent]]), [
    "a c",
    null,
    "base; accent",
  ]);
  assert.deepEqual(styleq([base, base]), ["a b a", null, "base; base"]);
});
test("inline values, resets and variables preserve zero and omitted overrides", () => {
  const a = { color: "red", width: 2, top: 1 };
  const b = { $$css: true, width: "wide", color: "blue", top: null };
  const v = { "--size": 0, width: undefined, color: "" };
  assert.deepEqual(styleq(a, b, v), ["wide", { "--size": 0, color: "" }, ""]);
  assert.deepEqual(styleq.factory({ disableMix: true })(a, b, v), [
    "wide blue",
    { color: "", width: undefined, top: 1, "--size": 0 },
    "",
  ]);
});
test("last definition wins even for changes to the same input", () => {
  const a = { $$css: true, key: "one" };
  assert.equal(styleq(a)[0], "one");
  a.key = "two";
  a.another = "three";
  assert.equal(styleq(a)[0], "two three");
  const vars = { "--value": "live" };
  styleq(vars)[1]["--value"] = "changed";
  assert.equal(vars["--value"], "live");
});
test("only own keys participate and special inline names stay data", () => {
  const inherited = Object.create({ $$css: true, background: "unintended" });
  inherited.color = "red";
  const odd = JSON.parse(
    '{"__proto__":"custom","toString":0,"constructor":"literal"}',
  );
  const result = styleq(inherited, odd)[1];
  assert.equal(Object.getPrototypeOf(result), Object.prototype);
  assert.deepEqual(result, { color: "red", ...odd });
  assert.deepEqual(styleq({ $$css: true, ...odd }), [
    "custom literal",
    null,
    "",
  ]);
});
test("transforms receive leaves in priority order and can change the kind of rule", () => {
  const seen = [];
  const merge = styleq.factory({
    transform: (rule) => {
      seen.push(rule);
      return rule === true ? { $$css: true, x: "compiled" } : rule;
    },
  });
  const first = { x: "left", y: 1 };
  assert.deepEqual(merge(first, [false, true]), ["compiled", { y: 1 }, ""]);
  assert.deepEqual(seen, [true, first]);
});
test("deep nesting and repeated subarrays work, cyclic input fails explicitly", () => {
  const list = [{ $$css: "file", a: "valid" }];
  let nested = list;
  for (let i = 0; i < 10000; i++) nested = [nested];
  assert.deepEqual(styleq(nested, list), ["valid", null, "file; file"]);
  list.push(list);
  assert.throws(() => styleq(list), /Circular style list/);
});
test("large sets of slots preserve source order after overrides", () => {
  const first = Object.fromEntries(
    Array.from({ length: 80 }, (_, i) => ["slot" + i, i]),
  );
  const input = Object.entries(first).map(([key, value]) => ({ [key]: value }));
  const [, result] = styleq(...input, { slot0: "last", slot14: null });
  assert.equal(result.slot0, "last");
  assert.equal(Object.keys(result).at(-1), "slot0");
  assert.equal(Object.keys(result).length, 79);
  assert.equal("slot14" in result, false);
});

test("a cycle in a later traversal branch fails before replaying its fields", () => {
  let reads = 0;
  const branch = [];
  const value = { gap: 2 };
  const merge = styleq.factory({
    transform(rule) {
      if (rule === value) reads++;
      return rule;
    },
  });
  branch.push(branch, value);
  assert.throws(
    () => merge(branch, [[{ color: "navy" }]]),
    /Circular style list/,
  );
  assert.equal(reads, 1);
});

test("shared layout fragments stay reusable across shallow and deep paths", () => {
  const row = [{ $$css: true, axis: "row", spacing: "small" }];
  let nested = row;
  for (let i = 0; i < 20; i++) nested = [nested];
  const gap = { $$css: true, spacing: "large" };
  const variables = { "--gapScale": 0 };
  const layers = [row, [nested, [gap, variables]]];
  assert.deepEqual(styleq(layers), ["row large", { "--gapScale": 0 }, ""]);
  gap.spacing = null;
  variables["--gapScale"] = 3;
  assert.deepEqual(styleq(layers), ["row", { "--gapScale": 3 }, ""]);
});
