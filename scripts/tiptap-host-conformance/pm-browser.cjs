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
    const active = window.roundTrip(false);
    const moved = window.roundTrip(true);
    return {
      ...initial,
      before,
      bold,
      undo,
      redo,
      count,
      active,
      moved,
    };
  });
  if (process.env.VPM_EDITABLE === "1" && process.env.VPM_EDITING === "1") {
    result.shortcuts = await require("./shortcuts.cjs")(page);
    result.history = await page.evaluate(require("./history-stack.cjs"));
    assert.equal(result.history.length, 352);
  }
  result.schema = await page.evaluate(require("./schema-order.cjs"));
  assert.equal(result.schema.defaultType, "paragraph");
  assert.deepEqual(result.schema.htmlMarks, ["bold", "italic"]);
  result.closed = await page.evaluate(() => {
    editor.destroy();
    return !document.querySelector(".ProseMirror");
  });
  for (const k of [
    "doc",
    "state",
    "noLoadHistory",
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
  const common = { undo: true, queued: 1, redo: true, anchor: 7 };
  assert.deepEqual(result.active, { ...common, depth: 2, head: 3 });
  assert.deepEqual(result.moved, { ...common, depth: 3, head: 7 });
  return result;
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
