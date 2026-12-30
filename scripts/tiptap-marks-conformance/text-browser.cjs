"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
window.updates=0;
window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({text:false,trailingNode:false}),Subject],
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
        json: editor.getJSON(),
        text: editor.getText(),
        selection: editor.state.selection.toJSON(),
        updates,
      };
    });
    states.push(row);
    return row;
  }
  const literal = "<strong>π & a < b</strong> 🎲";
  await page.evaluate(
    (text) =>
      loadSilently({
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text }] }],
      }),
    literal,
  );
  const escaped = await snap();
  assert.equal(escaped.text, literal);
  assert.equal(await page.locator("main strong").count(), 0);
  assert.match(escaped.html, /&lt;strong&gt;/);
  for (const html of [
    escaped.html,
    "<p><strong>abc<em>δε</em></strong><u>e\u0301</u> 🇨🇦</p>",
    '<p><a href="https://example.org/">A &amp; B</a> <code>x&lt;y</code></p>',
    "<p>س + ١<br>漢字</p>",
    "<pre><code>  if (x &lt; y)\n\treturn x;\n</code></pre>",
  ]) {
    await page.evaluate((value) => loadSilently(value), html);
    const before = await snap();
    if (html.startsWith("<pre>"))
      assert.equal(before.text, "  if (x < y)\n\treturn x;\n");
    await page.evaluate((value) => loadSilently(value), before.json);
    const after = await snap();
    assert.equal(after.html, before.html);
    assert.deepEqual(after.json, before.json);
    assert.equal(after.updates, 0);
  }
  await page.evaluate(() => {
    loadSilently("<p><strong>AπB</strong> C</p>");
    editor.chain().focus().setTextSelection({ from: 2, to: 3 }).run();
  });
  await page.waitForFunction(() => editor.isFocused);
  await page.keyboard.insertText("🎲");
  const edited = await snap();
  assert.equal(edited.html, "<p><strong>A🎲B</strong> C</p>");
  assert.deepEqual(edited.selection, { type: "text", anchor: 4, head: 4 });
  await page.evaluate(() => editor.commands.undo());
  assert.equal((await snap()).text, "AπB C");
  await page.evaluate(() => editor.commands.redo());
  assert.equal((await snap()).html, edited.html);
  await page.evaluate(() =>
    editor.chain().setTextSelection({ from: 2, to: 7 }).toggleItalic().run(),
  );
  await snap();
  await page.keyboard.press("Backspace");
  assert.equal((await snap()).text, "A");
  return states;
}
browser("text", program, inspect, {}, ["current"]).catch(fail);
