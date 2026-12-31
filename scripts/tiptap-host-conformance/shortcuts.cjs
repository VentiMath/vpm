"use strict";
const assert = require("node:assert/strict");

// Exercise the registered extensions through the actual view rather than
// dispatching each command by hand. Compare document and selection after
// every key, so a later undo cannot mask a missed shortcut.
module.exports = async function shortcuts(page) {
  const mod = await page.evaluate(() =>
    /Mac|iP(hone|ad|od)/.test(navigator.platform) ? "Meta" : "Control",
  );
  const rows = [];
  async function load(content, selection) {
    await page.evaluate(({ content, selection }) => {
      editor.chain().setContent(content, { emitUpdate: false })
        .setMeta("addToHistory", false).setTextSelection(selection).run();
      editor.view.focus();
    }, { content, selection });
  }
  async function press(key, expected) {
    await page.keyboard.press(key);
    const row = await page.evaluate(() => {
      editor.state.doc.check();
      return [editor.getHTML(), editor.state.selection.toJSON()];
    });
    assert.match(row[0], expected, key + " produced " + row[0]);
    rows.push(row);
  }
  await load("<p>Proof</p>", { from: 1, to: 6 });
  await press(mod + "+b", /<strong>Proof<\/strong>/);
  await press(mod + "+z", /^<p>Proof<\/p>$/);
  await press(mod + "+Shift+z", /<strong>Proof<\/strong>/);
  await press(mod + "+i", /<em>/);
  await load("<p>two lines</p>", 4);
  await press("Shift+Enter", /^<p>two<br> lines<\/p>$/);
  await press("Enter", /<\/p><p>/);
  await press("Backspace", /^<p>two<br> lines<\/p>$/);
  // Include the trailing paragraph SimpleEditor keeps after a final list.
  const list = "<ul><li><p>a</p></li><li><p>b</p></li></ul><p></p>";
  await load(list, 8);
  await press("Tab", /<p>a<\/p><ul><li><p>b/);
  await press("Shift+Tab", /<\/li><li><p>b/);
  assert.equal(rows.at(-1)[0], list);
  return rows;
};
