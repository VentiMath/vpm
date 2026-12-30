"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
window.start=levels=>{
 window.editor?.destroy()
 window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({heading:false,link:false,underline:false,trailingNode:false}),
 Subject.configure(levels?{levels}:{}),TextAlign.configure({types:["heading","paragraph"]})]
 })
}
start()
for(const level of [1,2,3,4]){
 const b=document.createElement("button")
 b.id="level"+level
 b.textContent="Heading "+level
 b.onclick=()=>{
   if(editor.isActive("heading",{level}))editor.chain().focus().setNode("paragraph").run()
   else editor.chain().focus().toggleNode("heading","paragraph",{level}).run()
 }
 document.querySelector("nav").append(b)
}
`;
async function inspect(page, tier, candidate) {
  const rows = [];
  const snap = async (label) => {
    const state = await page.evaluate(() => ({
      html: editor.getHTML(),
      doc: editor.getJSON(),
      from: editor.state.selection.from,
      to: editor.state.selection.to,
      levels: [1, 2, 3, 4].map((level) => [
        editor.can().toggleNode("heading", "paragraph", { level }),
        editor.isActive("heading", { level }),
      ]),
    }));
    rows.push([label, state]);
    return state;
  };
  async function reset(html, pos = 1) {
    await page.evaluate(
      ([content, selection]) =>
        editor
          .chain()
          .setContent(content, { emitUpdate: false })
          .focus()
          .setTextSelection(selection)
          .run(),
      [html, pos],
    );
    await page.waitForFunction(() => editor.isFocused);
  }
  const mod = await page.evaluate(() =>
    /Mac/.test(navigator.platform) ? "Meta" : "Control",
  );
  await reset('<p style="text-align: center"><strong>Test</strong> case</p>', {
    from: 1,
    to: 5,
  });
  for (const level of [1, 2, 3, 4, 4]) {
    await page.click("#level" + level);
    const state = await snap("Heading " + level);
    assert.equal(state.doc.content[0].content[0].marks[0].type, "bold");
    assert.equal(state.doc.content[0].attrs.textAlign, "center");
    assert.deepEqual([state.from, state.to], [1, 5]);
  }
  assert.equal(rows.at(-1)[1].doc.content[0].type, "paragraph");
  for (let level = 1; level <= 6; level++) {
    await reset("<p>abc</p>");
    await page.keyboard.press(mod + "+Alt+" + level);
    assert.equal(
      (await snap("key " + level)).doc.content[0].attrs.level,
      level,
    );
    await page.keyboard.press(mod + "+Alt+" + level);
    assert.equal((await snap("reset")).doc.content[0].type, "paragraph");
    await reset("<p></p>");
    await page.keyboard.type("#".repeat(level) + " ");
    assert.equal(
      (await snap("input " + level)).doc.content[0].attrs.level,
      level,
    );
  }
  await reset("<p>first</p><p>second</p>", { from: 1, to: 13 });
  await page.evaluate(() => editor.commands.setHeading({ level: 3 }));
  await snap("multiple paragraphs");
  await page.evaluate(() => editor.commands.toggleHeading({ level: 3 }));
  await snap("toggle");
  await reset(
    '<h1>Topic</h1><h2>Example</h2><hr><h2 style="text-align: left">Details</h2>',
  );
  const saved = await snap("load");
  await reset(saved.html);
  assert.deepEqual((await snap("HTML")).doc, saved.doc);
  await reset(saved.doc);
  assert.equal((await snap("JSON")).html, saved.html);
  for (const [levels, n] of [
    [[2, 4], 3],
    [[4, 1, 2], 1],
    [[4, 1, 2], 2],
  ]) {
    await page.evaluate((levels) => start(levels), levels);
    await reset("<p></p>");
    await page.keyboard.type("#".repeat(n) + " ");
    // Upstream's overlapping hash ranges all select the first matching level.
    const actual = await page.evaluate(() => editor.getHTML());
    const expected = candidate
      ? levels.includes(n)
        ? "<h" + n + "></h" + n + ">"
        : "<p>### </p>"
      : "<h4></h4>";
    assert.equal(actual, expected);
  }
  return rows;
}
browser("heading", program, inspect, { "text-align": "TextAlign" }, [
  "current",
]).catch(fail);
