"use strict";
const assert = require("node:assert/strict"),
  test = require("node:test");
const { Code, inputRegexMatch, pasteRegexMatch } = require("../index.cjs");

test("editing spans start on the opening tick, even after a surrogate pair", () => {
  for (const prefix of ["", "x", "π", "(", "a ", "🙂", "e\u0301"]) {
    const text = "`x + 1`",
      value = prefix + text;
    const expected = { index: prefix.length, text, replaceWith: "x + 1" };
    assert.deepEqual(inputRegexMatch(value), expected);
    assert.deepEqual(pasteRegexMatch(value), [expected]);
    assert.equal(value.slice(0, expected.index), prefix);
    assert.equal(inputRegexMatch(value + "."), null);
  }
});
test("paste multiple code spans without changing their surrounding text", () => {
  const text = "Try (`**`), `⌘+B` and `->`.";
  let decoded = text;
  for (const m of pasteRegexMatch(text).reverse()) {
    assert.equal(text.slice(m.index, m.index + m.text.length), m.text);
    decoded =
      decoded.slice(0, m.index) +
      m.replaceWith +
      decoded.slice(m.index + m.text.length);
  }
  assert.equal(decoded, "Try (**), ⌘+B and ->.");
  assert.deepEqual(pasteRegexMatch("```code```"), []);
  for (const value of [
    "`",
    "``",
    "``x`",
    "`x``",
    "unfinished `value",
    "`".repeat(65536),
  ]) {
    assert.equal(inputRegexMatch(value), null);
    assert.deepEqual(pasteRegexMatch(value), []);
  }
});
test("inline code excludes all marks and the shortcut reports the command outcome", () => {
  assert.equal(Code.config.code, true);
  assert.equal(Code.config.exitable, true);
  assert.equal(Code.config.excludes, "_");
  const keys = Code.config.addKeyboardShortcuts.call({
    editor: { commands: { toggleCode: () => false } },
  });
  assert.equal(keys["Mod-e"](), false);
});
