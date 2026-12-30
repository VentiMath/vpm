"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { Strike, inputRegex, pasteRegex } = require("../index.cjs");

test("one pasted decoration can carry two marks", () => {
  const rules = Strike.config.parseHTML();
  assert.deepEqual(
    rules.slice(0, 3).map((r) => r.tag),
    ["s", "del", "strike"],
  );
  const css = rules.at(-1);
  assert.equal(css.consuming, false);
  for (const value of [
    "underline line-through",
    "LINE-THROUGH",
    "solid\tline-through red",
  ])
    assert.deepEqual(css.getAttrs(value), {});
  for (const value of [
    "var(--line-through)",
    "no-line-through",
    "line-throughish",
    "underline",
  ])
    assert.equal(css.getAttrs(value), false);
});
test("strike uses complete tilde pairs on a word boundary", () => {
  assert.deepEqual(Array.from("try ~~ this ~~".match(inputRegex)), [
    " ~~ this ~~",
    "~~ this ~~",
    " this ",
  ]);
  for (const text of [
    "~one~",
    "a~~word~~",
    "~~ ~~",
    "~~~word~~~",
    "~~x~y~~",
    "~~" + " ".repeat(65536) + "~~",
  ])
    assert.equal(text.match(inputRegex), null);
  assert.deepEqual(
    Array.from("~~one~~ vs ~~two~~".matchAll(pasteRegex), (m) => m[2]),
    ["one", "two"],
  );
});
test("the shortcut reports the host command result", () => {
  const keys = Strike.config.addKeyboardShortcuts.call({
    editor: { commands: { toggleStrike: () => false } },
  });
  assert.equal(keys["Mod-Shift-s"](), false);
});
