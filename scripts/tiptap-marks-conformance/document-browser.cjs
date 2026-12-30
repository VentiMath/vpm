"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
window.updates=0;
window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({document:false}),Subject],
 onUpdate:()=>window.updates++
});
window.loadSilently=content=>editor.chain().setContent(content,{emitUpdate:false}).setMeta("addToHistory",false).run();
`;
async function inspect(page) {
  const states = [];
  async function snap() {
    const row = await page.evaluate(() => {
      editor.state.doc.check();
      return {
        html: editor.getHTML(),
        doc: editor.getJSON(),
        selection: editor.state.selection.toJSON(),
        updates,
        undo: editor.can().undo(),
      };
    });
    states.push(row);
    return row;
  }
  assert.equal((await snap()).html, "<p></p>");
  for (const html of [
    "",
    "<p>α</p><p>β</p>",
    "<ul><li>One<ol><li>Two</li></ol></li></ul>",
    "<blockquote><p>Proof</p></blockquote><pre><code>x &lt; y</code></pre>",
    "<p>First</p><hr>",
    "<h2>Final</h2>",
  ]) {
    await page.evaluate((value) => loadSilently(value), html);
    const saved = await snap();
    assert.equal(saved.doc.type, "doc");
    assert.equal(saved.doc.content.at(-1).type, "paragraph");
    await page.evaluate((value) => loadSilently(value), saved.doc);
    const restored = await snap();
    assert.equal(restored.html, saved.html);
    assert.equal(restored.updates, 0);
    assert.equal(restored.undo, false);
  }
  await page.evaluate(() => editor.chain().focus("end").run());
  await page.waitForFunction(() => editor.isFocused);
  await page.keyboard.type("Answer");
  assert.match((await snap()).html, /<p>Answer<\/p>$/);
  await page.evaluate(() => editor.commands.undo());
  assert.equal((await snap()).html, "<h2>Final</h2><p></p>");
  await page.evaluate(() => editor.commands.redo());
  await snap();
  await page.evaluate(() => editor.chain().selectAll().deleteSelection().run());
  assert.equal((await snap()).html, "<p></p>");
  return states;
}
browser("document", program, inspect, {}, ["current"]).catch(fail);
