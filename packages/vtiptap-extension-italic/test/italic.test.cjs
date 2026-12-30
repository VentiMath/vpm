"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  Italic,
  starInputRegex,
  underscoreInputRegex,
  underscorePasteRegex,
} = require("../index.cjs");
test("normal style suppresses a legacy italic tag and clears just this mark", () => {
  const [em, i, clear, style] = Italic.config.parseHTML.call(Italic);
  assert.equal(em.tag, "em");
  assert.equal(i.tag, "i");
  assert.equal(i.getAttrs({ style: { fontStyle: "normal" } }), false);
  assert.equal(i.getAttrs({ style: { fontStyle: "italic" } }), null);
  assert.equal(style.style, "font-style=italic");
  assert.equal(clear.style, "font-style=normal");
  assert.equal(clear.clearMark({ type: { name: "bold" } }), false);
  assert.ok(clear.clearMark({ type: { name: "italic" } }));
});
test("single markers leave identifiers and double markers alone", () => {
  assert.equal("a_i_j".match(underscoreInputRegex), null);
  assert.equal("**proof**".match(starInputRegex), null);
  assert.equal("__proof__".match(underscoreInputRegex), null);
  assert.equal(("*" + " ".repeat(65536) + "*").match(starInputRegex), null);
  assert.deepEqual(Array.from("x _ step _".match(underscoreInputRegex)), [
    " _ step _",
    "_ step _",
    " step ",
  ]);
  assert.deepEqual(
    Array.from("_π_ and _x_".matchAll(underscorePasteRegex), (m) => m[2]),
    ["π", "x"],
  );
});
test("both keyboard spellings invoke the italic command", () => {
  let calls = 0;
  const keys = Italic.config.addKeyboardShortcuts.call({
    editor: { commands: { toggleItalic: () => ++calls } },
  });
  assert.equal(keys["Mod-i"](), 1);
  assert.equal(keys["Mod-I"](), 2);
});
