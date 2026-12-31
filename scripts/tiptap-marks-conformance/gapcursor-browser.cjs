"use strict";
const assert = require("node:assert/strict");
require("./cursor-browser.cjs")("gapcursor", async (page) => {
  const rows = [];
  async function snap() {
    const result = await page.evaluate(() => {
      const { selection, doc } = editor.state;
      doc.check();
      const hint = view.dom.querySelector(".ProseMirror-gapcursor");
      return {
        selection: selection.toJSON(),
        hint: hint?.classList.contains("ProseMirror-gapcursor") ?? false,
        html: editor.getHTML(),
      };
    });
    assert.equal(result.hint, result.selection.type === "gapcursor");
    rows.push(result);
    return result;
  }
  for (const dir of ["Right", "Left", "Down", "Up"]) {
    await page.evaluate((dir) => {
      start("<hr><hr>");
      editor.commands.setNodeSelection(["Right", "Down"].includes(dir) ? 0 : 1);
      view.focus();
    }, dir);
    await page.keyboard.press("Arrow" + dir);
    assert.deepEqual((await snap()).selection, { type: "gapcursor", pos: 1 });
    await page.keyboard.press("Arrow" + dir);
    await snap();
  }
  await page.evaluate(() => {
    start("<blockquote><hr><hr></blockquote><p>after</p>");
    editor.commands.setNodeSelection(1);
    view.focus();
  });
  await page.keyboard.press("ArrowRight");
  assert.equal((await snap()).selection.pos, 2);
  await page.keyboard.type("x");
  assert.match((await snap()).html, /<p>x<\/p>/);
  await page.evaluate(() => editor.commands.undo());
  await snap();
  await page.evaluate(() => editor.commands.redo());
  await snap();
  await page.evaluate(() => {
    start("<hr><hr>");
    const state = editor.state;
    view.dispatch(
      state.tr.setSelection(
        Selection.fromJSON(state.doc, { type: "gapcursor", pos: 1 }),
      ),
    );
    view.focus();
    view.dom.dispatchEvent(
      new InputEvent("beforeinput", {
        bubbles: true,
        inputType: "insertCompositionText",
        data: "π",
        isComposing: true,
      }),
    );
  });
  assert.equal((await snap()).selection.type, "text");
  await page.evaluate(() => {
    start("<p>abc</p><hr><hr>");
    editor.commands.setTextSelection(2);
    view.focus();
  });
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => editor.state.selection.head === 3, null, {
    timeout: 2500,
  });
  assert.equal((await snap()).selection.head, 3);
  // Check drag feedback while a gap selection already owns a widget.
  const intersection = await page.evaluate(() => {
    start("<hr><hr>");
    const { doc, tr } = view.state;
    view.dispatch(
      tr.setSelection(Selection.fromJSON(doc, { type: "gapcursor", pos: 1 })),
    );
    const r = view.dom.firstChild.getBoundingClientRect();
    view.dom.dispatchEvent(
      new DragEvent("dragover", {
        bubbles: true,
        clientX: r.left + 3,
        clientY: r.top + 1,
      }),
    );
    const markers = [
      document.querySelectorAll(".hint").length,
      view.dom.querySelectorAll(".ProseMirror-gapcursor").length,
    ];
    view.dom.dispatchEvent(new DragEvent("dragleave", { bubbles: true }));
    return markers.concat(
      document.querySelectorAll(".hint").length,
      view.dom.querySelectorAll(".ProseMirror-gapcursor").length,
    );
  });
  assert.deepEqual(intersection, [1, 1, 0, 1]);
  rows.push(intersection);
  return rows;
});
