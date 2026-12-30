"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
import {closeHistory} from "@tiptap/pm/history"
window.isolate=()=>editor.view.dispatch(closeHistory(editor.state.tr))
window.updates=0
window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({horizontalRule:false,heading:false,trailingNode:false,link:false,underline:false}),
 Subject,Heading,TextAlign.configure({types:["paragraph","heading"]}),Typography,Image],
 onUpdate(){window.updates++}
})
`;
async function inspect(page) {
  const rows = [];
  const snap = async (action) => {
    const record = await page.evaluate(() => ({
      html: editor.getHTML(),
      doc: editor.getJSON(),
      from: editor.state.selection.from,
      to: editor.state.selection.to,
      parent: editor.state.selection.$from.parent.type.name,
      can: editor.can().setHorizontalRule(),
    }));
    rows.push([action, record]);
    return record;
  };
  async function reset(content, at = 1) {
    await page.evaluate(
      ([c, x]) => {
        editor
          .chain()
          .setContent(c, { emitUpdate: false })
          .setMeta("addToHistory", false)
          .run();
        editor.chain().focus().setTextSelection(x).run();
        window.isolate();
      },
      [content, at],
    );
    await page.waitForFunction(() => editor.isFocused);
  }
  const html = '<p>Example</p><hr><h2 style="text-align: left;">Details</h2>';
  await reset(html);
  const saved = await snap("load");
  assert.equal(saved.html, html);
  await reset(saved.doc);
  assert.equal((await snap("JSON")).html, html);
  await reset(saved.html);
  assert.deepEqual((await snap("HTML")).doc, saved.doc);
  assert.deepEqual(
    await page.evaluate(() => [window.updates, editor.can().undo()]),
    [0, false],
  );
  await reset('<p>abc</p><h2 style="text-align: left;">Details</h2>', 4);
  await page.evaluate(() => editor.commands.setHorizontalRule());
  const placed = await snap("before heading");
  assert.equal(placed.parent, "heading");
  assert.equal(placed.from, 7);
  await page.evaluate(() => editor.commands.undo());
  await snap("undo");
  await page.evaluate(() => editor.commands.redo());
  assert.deepEqual((await snap("redo")).doc, placed.doc);
  for (const text of ["---", "—-", "___ ", "*** ", "***", "a---"]) {
    await reset("<p></p>");
    await page.keyboard.type(text);
    const state = await snap("typing " + text);
    if (text !== "***" && text !== "a---") {
      assert.equal(state.html, "<hr><p></p>");
      await page.keyboard.type("x");
      assert.equal((await snap("type after divider")).html, "<hr><p>x</p>");
    }
  }
  for (const [doc, pos] of [
    ["<p>abc</p>", 1],
    ["<p>abc</p>", 2],
    ["<p>abc</p>", 4],
    ["<p>abc</p><p>def</p>", { from: 2, to: 8 }],
    ["<p>abc</p>", { from: 1, to: 4 }],
    ["<pre>abc</pre>", 2],
    ["<blockquote><p>abc</p></blockquote>", 5],
    ["<ul><li><p>abc</p></li></ul>", 4],
    ["<p>a</p><hr><p>b</p>", 2],
  ]) {
    await reset(doc, pos);
    await page.evaluate(() => editor.chain().focus().setHorizontalRule().run());
    await snap("insert");
  }
  await reset('<p>x</p><img src="/example.png" alt="Example"><p>after</p>');
  await page.evaluate(() =>
    editor.chain().setNodeSelection(3).setHorizontalRule().run(),
  );
  const image = await snap("after selected image");
  assert.deepEqual(
    image.doc.content.map((n) => n.type),
    ["paragraph", "image", "horizontalRule", "paragraph"],
  );
  return rows;
}
browser(
  "horizontal-rule",
  program,
  inspect,
  {
    heading: "Heading",
    "text-align": "TextAlign",
    typography: "Typography",
    image: "Image",
  },
  ["current"],
).catch(fail);
