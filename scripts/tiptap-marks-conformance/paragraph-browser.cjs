"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
window.updates=0;
window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({paragraph:false,trailingNode:false}),Subject,TextAlign.configure({types:['heading','paragraph']})],
 onUpdate:()=>window.updates++
});
window.silent=(content)=>editor.chain().setContent(content,{emitUpdate:false}).setMeta('addToHistory',false).run();
`;
async function inspect(page) {
  const rows = [];
  const take = async (label) => {
    const state = await page.evaluate(() => {
      editor.state.doc.check();
      return {
        html: editor.getHTML(),
        json: editor.getJSON(),
        selection: editor.state.selection.toJSON(),
        text: editor.getText(),
      };
    });
    rows.push([label, state]);
    return state;
  };
  assert.equal((await take("empty")).html, "<p></p>");
  for (const html of [
    "<p></p><p><strong>π</strong><br>second</p>",
    "<blockquote><p>Quote</p></blockquote><p></p>",
    "<ul><li><p>A</p><ol><li><p>B</p></li></ol></li></ul>",
    '<p style="text-align: right">Note</p><hr><p></p>',
  ]) {
    await page.evaluate((s) => silent(s), html);
    const loaded = await take("import");
    await page.evaluate((s) => silent(s), loaded.json);
    assert.equal((await take("JSON")).html, loaded.html);
  }
  assert.deepEqual(await page.evaluate(() => [updates, editor.can().undo()]), [
    0,
    false,
  ]);
  await page.evaluate(() => {
    silent('<p style="text-align: center"><strong>Proof</strong></p>');
    editor.chain().focus().setTextSelection(3).run();
  });
  await page.waitForFunction(() => editor.isFocused);
  for (const level of [1, 2, 3, 4]) {
    await page.evaluate(
      (l) => editor.commands.toggleNode("heading", "paragraph", { level: l }),
      level,
    );
    await take("heading " + level);
    await page.evaluate(() => editor.commands.setNode("paragraph"));
    assert.match((await take("toolbar")).html, /text-align: center/);
  }
  await page.evaluate(() => editor.commands.setHeading({ level: 2 }));
  const mod = await page.evaluate(() =>
    /Mac/.test(navigator.platform) ? "Meta" : "Control",
  );
  await page.keyboard.press(mod + "+Alt+0");
  assert.equal((await take("shortcut")).json.content[0].type, "paragraph");
  await page.keyboard.press("Enter");
  await take("split");
  await page.keyboard.press("Backspace");
  await take("join");
  await page.evaluate(() => {
    silent("<p>End</p>");
    editor.chain().setTextSelection(4).setHorizontalRule().run();
  });
  assert.equal((await take("divider")).html, "<p>End</p><hr><p></p>");
  return rows;
}
browser("paragraph", program, inspect, { "text-align": "TextAlign" }, [
  "current",
]).catch(fail);
