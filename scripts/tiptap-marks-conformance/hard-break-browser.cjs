"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
window.start=keepMarks=>{
 window.editor?.destroy();
 window.updates=0;
 window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({hardBreak:false,trailingNode:false,link:false}),Subject.configure({keepMarks}),Link.configure({openOnClick:false}),TaskList,TaskItem.configure({nested:true}),TextAlign.configure({types:['paragraph','heading']})],
 onUpdate(){window.updates++}
 });
};
start(true);
`;
async function inspect(page) {
  const rows = [];
  const mod = await page.evaluate(() =>
    /Mac/.test(navigator.platform) ? "Meta" : "Control",
  );
  async function reset(content, pos) {
    await page.evaluate(
      ([html, offset]) => {
        editor
          .chain()
          .setContent(html, { emitUpdate: false })
          .setMeta("addToHistory", false)
          .setTextSelection(offset)
          .focus()
          .run();
      },
      [content, pos],
    );
    await page.waitForFunction(() => editor.isFocused);
  }
  async function take(label) {
    const row = await page.evaluate(() => {
      editor.state.doc.check();
      return {
        html: editor.getHTML(),
        json: editor.getJSON(),
        text: editor.getText(),
        selection: editor.state.selection.toJSON(),
      };
    });
    rows.push([label, row]);
    return row;
  }
  await reset('<p style="text-align: center">a<br>b<br><br>π</p>', 2);
  const saved = await take("import");
  assert.equal(saved.text, "a\nb\n\nπ");
  await reset(saved.json, 2);
  assert.deepEqual(await take("JSON"), saved);
  assert.deepEqual(
    await page.evaluate(() => [window.updates, editor.can().undo()]),
    [0, false],
  );
  await reset("<p>abc</p>", 2);
  await page.keyboard.press("Shift+Enter");
  assert.equal((await take("insert")).html, "<p>a<br>bc</p>");
  await page.evaluate(() => editor.commands.undo());
  assert.equal((await take("undo")).text, "abc");
  await page.evaluate(() => editor.commands.redo());
  assert.equal((await take("redo")).text, "a\nbc");
  for (const key of ["Shift+Enter", mod + "+Enter"]) {
    for (const [html, at] of [
      ["<h2>AB</h2>", 2],
      ["<ul><li><p>AB</p></li></ul>", 4],
      ["<pre><code>AB</code></pre>", 2],
      ['<p><a href="https://example.org">AB</a></p>', 2],
    ]) {
      await reset(html, at);
      await page.keyboard.press(key);
      await take(key);
      await page.keyboard.type("z");
      await take("continue");
    }
  }
  await reset("<p>one</p><p>two</p>", 1);
  assert.ok(
    await page.evaluate(() => {
      editor
        .chain()
        .setTextSelection({ from: 1, to: 9 })
        .toggleTaskList()
        .run();
      let pos;
      editor.state.doc.descendants((n, p) => {
        if (n.text === "two") pos = p + 1;
      });
      return editor
        .chain()
        .setTextSelection(pos)
        .sinkListItem("taskItem")
        .run();
    }),
  );
  await page.keyboard.press("Shift+Enter");
  assert.match((await take("nested task")).html, /t<br>wo/);
  await reset("<pre><code>Line 1\nLine 2</code></pre>", 3);
  await page.evaluate(() => editor.commands.setParagraph());
  assert.equal((await take("code to text")).html, "<p>Line 1<br>Line 2</p>");
  await page.evaluate(() => editor.commands.setCodeBlock());
  assert.equal((await take("back to code")).text, "Line 1\nLine 2");
  for (const keep of [false, true]) {
    await page.evaluate((value) => window.start(value), keep);
    await reset("<p><strong>AB</strong></p>", 2);
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("z");
    assert.equal(
      (await take("keep " + keep)).html,
      keep
        ? "<p><strong>A</strong><br><strong>zB</strong></p>"
        : "<p><strong>A</strong><br>z<strong>B</strong></p>",
    );
  }
  return rows;
}
browser(
  "hard-break",
  program,
  inspect,
  {
    "text-align": "TextAlign",
    link: "Link",
    "task-item": "TaskItem",
    "task-list": "TaskList",
  },
  ["current"],
).catch(fail);
