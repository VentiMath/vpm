"use strict";
const { compare } = require("./browser.cjs");
const assert = require("node:assert/strict");
compare("pm-entry.js", async (page) => {
  const result = await page.evaluate(() => {
    const before = editor.getHTML();
    editor.commands.toggleBold();
    const bold = editor.getHTML();
    const undo = editor.commands.undo() && editor.getHTML() === before;
    const redo = editor.commands.redo() && editor.getHTML() === bold;
    const count = edits.length;
    editor.destroy();
    return {
      ...initial,
      before,
      bold,
      undo,
      redo,
      count,
      closed: !document.querySelector(".ProseMirror"),
    };
  });
  for (const k of [
    "doc",
    "state",
    "view",
    "text",
    "selection",
    "decoration",
    "silent",
    "undo",
    "redo",
    "closed",
  ])
    assert.ok(result[k], k);
  assert.match(result.bold, /<strong>abc<\/strong>/);
  assert.match(result.bold, /nested/);
  assert.equal(result.count, 3);
  return result;
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
