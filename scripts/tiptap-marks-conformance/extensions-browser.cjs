"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
window.start=(trailing=false)=>{
 window.editor?.destroy();
 window.updates=0;
 window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[
 StarterKit.configure({gapcursor:false,dropcursor:false,undoRedo:false,trailingNode:false}),
 Subject.Dropcursor.configure({class:"target-line",width:3,color:"blue"}),
 Subject.Gapcursor,Subject.UndoRedo,
 ...(trailing ? [Subject.TrailingNode.configure(trailing)] : [])
 ],
 onUpdate:()=>window.updates++
 });
};
window.loadSilently=(content,skip=false)=>editor.chain().setContent(content,{emitUpdate:false}).setMeta("addToHistory",false).setMeta(Subject.skipTrailingNodeMeta,skip).run();
start();
`;
async function inspect(page) {
  const rows = [];
  async function snap() {
    const row = await page.evaluate(() => {
      editor.state.doc.check();
      return {
        html: editor.getHTML(),
        selection: editor.state.selection.toJSON(),
        undo: editor.can().undo(),
        redo: editor.can().redo(),
        updates,
      };
    });
    rows.push(row);
    return row;
  }
  await page.evaluate(() => {
    loadSilently("<h2>Question</h2><p>Test</p>");
    editor.chain().focus("end").run();
  });
  await page.waitForFunction(() => editor.isFocused);
  const saved = await snap();
  assert.equal(saved.updates, 0);
  assert.equal(saved.undo, false);
  await page.keyboard.type(" me");
  const changed = await snap();
  assert.equal(changed.undo, true);
  const mod = await page.evaluate(() =>
    /Mac/.test(navigator.platform) ? "Meta" : "Control",
  );
  for (const key of ["z", "Shift+z", "z", "y"]) {
    await page.keyboard.press(mod + "+" + key);
    assert.equal((await snap()).html, key === "z" ? saved.html : changed.html);
  }
  await page.evaluate(() => editor.chain().focus().undo().run());
  assert.equal((await snap()).html, saved.html);
  await page.evaluate(() => editor.chain().focus().redo().run());
  assert.equal((await snap()).html, changed.html);
  await page.evaluate(() => {
    start();
    loadSilently("<hr><hr>");
    const s = editor.state;
    // Use the gap cursor plugin's keyboard path at a non-text boundary.
    editor.commands.setNodeSelection(0);
    editor.view.focus();
  });
  await page.keyboard.press("ArrowRight");
  const gap = await snap();
  assert.equal(gap.selection.type, "gapcursor");
  assert.equal(await page.locator(".ProseMirror-gapcursor").count(), 1);
  await page.keyboard.press("ArrowRight");
  await snap();
  const drop = await page.evaluate(() => {
    const view = editor.view,
      r = view.dom.firstChild.getBoundingClientRect();
    view.dom.dispatchEvent(
      new DragEvent("dragover", {
        clientX: r.left + 4,
        clientY: r.top + 1,
        bubbles: true,
        cancelable: true,
      }),
    );
    const hint = document.querySelector(".target-line");
    const observed = hint && [hint.style.backgroundColor, hint.style.height];
    view.dom.dispatchEvent(new DragEvent("dragleave", { bubbles: true }));
    return observed;
  });
  assert.deepEqual(drop, ["blue", "3px"]);
  rows.push(drop);
  for (const settings of [
    false,
    {},
    { notAfter: "heading" },
    { notAfter: ["heading", "horizontalRule"] },
    { node: "heading" },
  ]) {
    await page.evaluate((opts) => start(opts), settings);
    for (const html of ["<h2>End</h2>", "<hr>", "<p>End</p>"]) {
      await page.evaluate((h) => loadSilently(h), html);
      const row = await snap();
      assert.equal(row.undo, false);
      assert.equal(row.updates, 0);
      if (settings === false) assert.equal(row.html, html);
    }
    await page.evaluate(() => loadSilently("<h2>Omit</h2>", true));
    assert.equal((await snap()).html, "<h2>Omit</h2>");
    await page.evaluate(() => editor.commands.setTextSelection(1));
    await snap();
  }
  return rows;
}
browser("extensions", program, inspect, {}, ["current"], true).catch(fail);
