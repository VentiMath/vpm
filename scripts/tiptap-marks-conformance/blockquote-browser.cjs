"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
window.editor=new Editor({
 element:document.querySelector("main"),
 extensions:[StarterKit.configure({blockquote:false,trailingNode:false,codeBlock:false,link:false,underline:false}),Subject, CodeBlock],
 content:"<p>proof</p>"
});
const button=document.createElement("button");
button.textContent="Blockquote";
button.onclick=()=>editor.chain().focus().toggleWrap("blockquote").run();
document.querySelector("nav").append(button);
`;
async function inspect(page) {
  const rows = [];
  async function snap(action) {
    const value = await page.evaluate(() => ({
      json: editor.getJSON(),
      html: editor.getHTML(),
      active: editor.isActive("blockquote"),
      enabled: editor.can().toggleWrap("blockquote"),
      from: editor.state.selection.from,
      to: editor.state.selection.to,
    }));
    rows.push([action, value]);
    return value;
  }
  async function select(html, pos) {
    await page.evaluate(
      ([doc, p]) =>
        editor
          .chain()
          .setContent(doc, { emitUpdate: false })
          .focus()
          .setTextSelection(p)
          .run(),
      [html, pos],
    );
    await page.waitForFunction(() => editor.isFocused);
  }
  const rich = "<p><em>π</em> &amp; x</p><p><strong>Proof</strong></p>";
  await select(rich, { from: 1, to: 12 });
  await page.click("button");
  const first = await snap("wrap");
  assert.equal(first.html, "<blockquote>" + rich + "</blockquote>");
  await page.waitForFunction(() => editor.isFocused);
  await page.keyboard.press(
    await page.evaluate(() =>
      /Mac/.test(navigator.platform) ? "Meta+Shift+b" : "Control+Shift+b",
    ),
  );
  assert.equal((await snap("key")).html, rich);
  for (const command of [
    "setBlockquote",
    "unsetBlockquote",
    "toggleBlockquote",
  ]) {
    await page.evaluate((k) => editor.commands[k](), command);
    await snap(command);
  }
  await select(first.html, 2);
  assert.deepEqual((await snap("HTML reload")).json, first.json);
  await select(first.json, 2);
  assert.equal((await snap("JSON reload")).html, first.html);
  const example = "<blockquote><p>a</p><p>b</p><p>c</p></blockquote>";
  for (const pos of [5, 2, 6, { from: 5, to: 6 }]) {
    await select(example, pos);
    await page.keyboard.press("Backspace");
    const v = await snap("Backspace");
    if (pos === 5)
      assert.equal(
        v.html,
        "<blockquote><p>a</p></blockquote><p>b</p><blockquote><p>c</p></blockquote>",
      );
  }
  for (const doc of [
    "<blockquote><blockquote><p>π</p></blockquote></blockquote>",
    "<blockquote><ul><li><p>Proof</p></li></ul></blockquote>",
    "<blockquote><pre><code>  a\n  b</code></pre></blockquote>",
  ]) {
    await select(doc, doc.includes("<ul>") ? 4 : doc.includes("<pre>") ? 2 : 3);
    await snap("nested");
    await page.keyboard.press("Backspace");
    await snap("nested backspace");
  }
  await select("<p></p>", 1);
  await page.keyboard.type("> ");
  assert.ok((await snap("input rule")).active);
  await page.keyboard.type("a");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  assert.equal((await snap("leave")).active, false);
  return rows;
}
browser("blockquote", program, inspect, { "code-block": "CodeBlock" }, [
  "current",
]).catch(fail);
