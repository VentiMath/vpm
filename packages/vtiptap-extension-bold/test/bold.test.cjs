"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const {
  Bold,
  starInputRegex,
  underscoreInputRegex,
  starPasteRegex,
} = require("../index.cjs");
test("legacy bold accepts explicit weight and ignores a normal-weight wrapper", () => {
  const [strong, b, clear, weight] = Bold.config.parseHTML.call(Bold);
  assert.equal(strong.tag, "strong");
  assert.equal(b.tag, "b");
  assert.equal(b.getAttrs({ style: { fontWeight: "normal" } }), false);
  assert.equal(b.getAttrs({ style: { fontWeight: "700" } }), null);
  for (const v of ["bold", "bolder", "500", "750", "999"])
    assert.equal(weight.getAttrs(v), null);
  for (const v of ["normal", "400", "499", "1000", "700px"])
    assert.equal(weight.getAttrs(v), false);
  assert.equal(clear.style, "font-weight=400");
  assert.ok(clear.clearMark({ type: { name: "bold" } }));
  assert.equal(clear.clearMark({ type: { name: "italic" } }), false);
});
test("double fences preserve captured spaces and skip markers inside words", () => {
  assert.deepEqual(Array.from("x ** step **".match(starInputRegex)), [
    " ** step **",
    "** step **",
    " step ",
  ]);
  assert.equal("__π__".match(underscoreInputRegex)[2], "π");
  assert.equal("x__i__".match(underscoreInputRegex), null);
  assert.equal("*alpha*".match(starInputRegex), null);
  assert.equal(("**" + " ".repeat(65536) + "**").match(starInputRegex), null);
  assert.deepEqual(
    Array.from("**a** and **b**".matchAll(starPasteRegex), (m) => m[2]),
    ["a", "b"],
  );
});
test("both keyboard spellings return the editor command result", () => {
  const keys = Bold.config.addKeyboardShortcuts.call({
    editor: { commands: { toggleBold: () => false } },
  });
  for (const key of ["Mod-b", "Mod-B"]) assert.equal(keys[key](), false);
});
