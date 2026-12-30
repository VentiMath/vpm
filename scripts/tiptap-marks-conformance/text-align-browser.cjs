"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
 const align=Subject.configure({types:["heading","paragraph"]});
 const editor=window.editor=new Editor({element:document.querySelector("main"),extensions:[kit,align],
  content:'<h2>First</h2><p>Second</p><p>Third</p>'});
 for(const value of ["left","center","right","justify"]){
   const button=document.createElement('button');
   button.textContent=value;
   button.onclick=()=>{if(editor.can().setTextAlign(value)) editor.chain().focus().setTextAlign(value).run()};
   document.querySelector('nav').append(button);
 }
`;
async function inspect(page, tier) {
  const rows = [];
  const capture = async () => {
    const row = await page.evaluate(() => ({
      doc: editor.getJSON(),
      html: editor.getHTML(),
      active: ["left", "right", "center", "justify"].map((textAlign) =>
        editor.isActive({ textAlign }),
      ),
      selection: [editor.state.selection.from, editor.state.selection.to],
      can: editor.can().setTextAlign("right"),
    }));
    rows.push(row);
    return row;
  };
  await page.evaluate(() =>
    editor.chain().focus().setTextSelection({ from: 2, to: 11 }).run(),
  );
  for (const value of ["left", "center", "right", "justify"]) {
    await page.getByRole("button", { name: value }).click();
    const { doc } = await capture();
    assert.deepEqual(
      doc.content.map((n) => n.attrs.textAlign),
      [value, value, null],
    );
    assert.equal(doc.content[0].attrs.level, 2);
  }
  await page.evaluate(() => editor.commands.unsetTextAlign());
  assert.doesNotMatch((await capture()).html, /text-align/);
  await page.locator(".ProseMirror").focus();
  await page.evaluate(() => editor.commands.setTextSelection(9));
  const mod = process.platform === "darwin" ? "Meta" : "Control";
  for (const key of ["e", "r", "j", "l"]) {
    await page.keyboard.press(mod + "+Shift+" + key);
    const { doc } = await capture();
    assert.equal(
      doc.content[1].attrs.textAlign,
      { e: "center", r: "right", j: "justify", l: "left" }[key],
    );
  }
  if (tier === "current") {
    await page.evaluate(() => editor.commands.toggleTextAlign("left"));
    assert.equal((await capture()).doc.content[1].attrs.textAlign, null);
    await page.evaluate(() => editor.commands.toggleTextAlign("right"));
    await capture();
  }
  await page.evaluate(() =>
    editor.commands.setContent(
      '<p style="text-align: right">Paste</p><h3 style="text-align: justify">Title</h3><pre><code>x</code></pre>',
    ),
  );
  const saved = await capture();
  await page.evaluate((doc) => editor.commands.setContent(doc), saved.doc);
  assert.equal((await capture()).html, saved.html);
  await page.evaluate(() =>
    editor.chain().selectAll().setTextAlign("center").run(),
  );
  assert.equal((await capture()).doc.content[2].attrs?.textAlign, undefined);
  await page.evaluate(() => editor.commands.undo());
  await capture();
  await page.evaluate(() => editor.commands.redo());
  await capture();
  return rows;
}
browser("text-align", program, inspect).catch(fail);
