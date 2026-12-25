"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const api = require("vinquirer-figures");
const { mainSymbols: full, fallbackSymbols: compact, replaceSymbols } = api;
test("the default import and the transpiled Inquirer require share a glyph set", async () => {
  const esm = await import("vinquirer-figures");
  assert.equal(api.__esModule, true);
  assert.ok(api.default === full || api.default === compact);
  for (const name of Object.keys(api)) assert.equal(esm[name], api[name]);
  assert.equal(api.default.line.repeat(3), "───");
  assert.equal(full.tick, "✔");
  assert.equal(compact.tick, "√");
});
test("one plugin cannot alter another plugin's status prefix", () => {
  for (const group of [full, compact]) {
    assert.ok(Object.isFrozen(group));
    assert.equal(Reflect.set(group, "tick", "oops"), false);
    assert.equal(Reflect.deleteProperty(group, "line"), false);
  }
});
test("converts only supported glyphs, keeps styling and repeated glyphs intact", () => {
  const text = "\x1b[32m✔✔\x1b[0m ─ ✘ ❯ ◉ ◯ ☒ ☐ ℹ ⚠ 你好 👋";
  const converted = "\x1b[32m√√\x1b[0m ─ × > (*) ( ) [×] [ ] i ‼ 你好 👋";
  assert.equal(replaceSymbols(text, { useFallback: true }), converted);
  assert.equal(replaceSymbols(converted, { useFallback: true }), converted);
  assert.equal(replaceSymbols(text, { useFallback: false }), text);
  assert.equal(replaceSymbols(text), api.default === full ? text : converted);
  assert.equal(replaceSymbols("", { useFallback: true }), "");
});
test("every public glyph has a matching fallback", () => {
  assert.equal(Object.keys(full).length, 18);
  assert.deepEqual(Object.keys(full).sort(), Object.keys(compact).sort());
  for (const [k, v] of Object.entries(full))
    assert.equal(replaceSymbols(v, { useFallback: true }), compact[k]);
});
