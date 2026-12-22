"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const potential = require("vis-potential-custom-element-name");
test("CommonJS and ESM share a predicate", async () => {
  assert.equal(
    (await import("vis-potential-custom-element-name")).default,
    potential,
  );
});
test("lowercase ASCII start and a hyphen anywhere after it", () => {
  for (const text of [
    "a-",
    "a--",
    "a.b-9",
    "a_3-.-",
    "lesson-note",
    "paper-𝔭",
    "x-💬",
    "x\u0300-",
    "a-·",
    "a-\u{effff}",
    "x-\u200d",
  ]) {
    assert.equal(potential(text), true, text);
  }
  for (const text of [
    "",
    "a",
    "section",
    "documentmock",
    "-a",
    "-x-",
    "A-b",
    "x-Y",
    "0-a",
    "π-p",
    "x:note",
    "class--Name",
    "x-\n",
    "x-a ",
    "x-💬:",
    "x\u0000-",
    "a-\ud800",
    "\udc00-a",
    "x-\u{f0000}",
    "x-\u037e",
  ]) {
    assert.equal(potential(text), false, text);
  }
});
test("reserved names are checked by the registry", () => {
  for (const name of [
    "annotation-xml",
    "color-profile",
    "font-face",
    "font-face-src",
    "font-face-uri",
    "font-face-format",
    "font-face-name",
    "missing-glyph",
  ])
    assert.equal(potential(name), true);
});
test("coerces once and preserves conversion exceptions", () => {
  let calls = 0;
  assert.equal(
    potential({
      [Symbol.toPrimitive](hint) {
        assert.equal(hint, "string");
        calls++;
        return "paper-sheet";
      },
    }),
    true,
  );
  assert.equal(calls, 1);
  assert.equal(potential(null), false);
  assert.equal(potential(undefined), false);
  assert.throws(() => potential(Symbol("a-b")), TypeError);
});
test("large hyphen runs still check the final code point", () => {
  const prefix = "a" + "-".repeat(160000);
  assert.equal(potential(prefix), true);
  assert.equal(potential(prefix + "!"), false);
});
