"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
window.start=(options={})=>{
 window.editor?.destroy();
 window.editor=new Editor({
   element:document.querySelector('main'),
   extensions:[StarterKit.configure({codeBlock:false,trailingNode:false,link:false,underline:false}),Subject.configure(options)],
   content:'<p>proof</p>'
 })
}
start()
const button=document.createElement('button')
button.textContent='Code Block'
button.onclick=()=>editor.chain().focus().toggleNode("codeBlock","paragraph").run()
document.querySelector("nav").append(button)
`;
async function inspect(page, tier, candidate) {
  const rows = [];
  const snap = async (label) => {
    const record = await page.evaluate(() => ({
      html: editor.getHTML(),
      json: editor.getJSON(),
      can: editor.can().toggleNode("codeBlock", "paragraph"),
      active: editor.isActive("codeBlock"),
      from: editor.state.selection.from,
      to: editor.state.selection.to,
    }));
    rows.push([label, record]);
    return record;
  };
  const setup = async (html, pos = 1) => {
    await page.evaluate(
      ([html, pos]) =>
        editor
          .chain()
          .setContent(html, { emitUpdate: false })
          .focus()
          .setTextSelection(pos)
          .run(),
      [html, pos],
    );
    await page.waitForFunction(() => editor.isFocused);
  };
  const key = (k) => page.keyboard.press(k);
  const shortcut = (await page.evaluate(() => /Mac/.test(navigator.platform)))
    ? "Meta+Alt+c"
    : "Control+Alt+c";
  await setup("<p>proof</p>", { from: 1, to: 6 });
  await page.click("button");
  assert.equal((await snap("toolbar")).html, "<pre><code>proof</code></pre>");
  await page.waitForFunction(() => editor.isFocused);
  await key(shortcut);
  assert.equal((await snap("shortcut")).html, "<p>proof</p>");
  await page.evaluate(() => editor.commands.setCodeBlock({ language: "ts" }));
  await snap("set");
  await page.evaluate(() => editor.commands.toggleCodeBlock());
  await snap("toggle");
  const html =
    '<pre><code class="token language-c++">  a &lt; b\n\n🙂 &amp; π</code></pre>';
  await setup(html);
  const saved = await snap("load");
  assert.equal(saved.json.content[0].attrs.language, "c++");
  await setup(saved.html);
  assert.deepEqual((await snap("reload")).json, saved.json);
  for (const fence of ["```js ", "~~~ ", "``` "]) {
    await setup("<p></p>");
    await page.keyboard.type(fence);
    assert.equal((await snap("typed " + fence)).active, true);
  }
  for (const [source, pos, k] of [
    ["<pre>abc</pre>", 1, "ArrowUp"],
    ["<pre>abc</pre>", 4, "ArrowDown"],
    ["<pre>abc</pre><p>next</p>", 4, "ArrowDown"],
    ["<pre>abc</pre>", 1, "Backspace"],
    ["<p>x</p><pre></pre>", 4, "Backspace"],
    ["<blockquote><pre>abc</pre></blockquote>", 5, "ArrowDown"],
  ]) {
    await setup(source, pos);
    await key(k);
    await snap(k);
  }
  await setup("<pre>π</pre>", 2);
  for (let i = 0; i < 3; i++) await key("Enter");
  assert.equal(
    (await snap("triple enter")).html,
    "<pre><code>π</code></pre><p></p>",
  );
  const paste = (metadata) =>
    page.evaluate((meta) => {
      const data = new DataTransfer();
      data.setData("vscode-editor-data", meta);
      data.setData("text/plain", " a\r\n  b");
      editor.view.dom.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    }, metadata);
  for (const [html, pos] of [
    ["<p></p>", 1],
    ["<p>XY</p>", 2],
    ["<pre>x</pre>", 2],
  ]) {
    await setup(html, pos);
    await paste('{"mode":"js"}');
    await snap("paste");
  }
  await page.evaluate(() =>
    window.start({ enableTabIndentation: true, tabSize: 2 }),
  );
  for (const pos of [2, { from: 1, to: 5 }]) {
    await setup("<pre>a\n bc</pre>", pos);
    await key("Tab");
    await snap("indent");
    await key("Shift+Tab");
    await snap("outdent");
  }
  if (candidate) {
    await setup("<pre>   ab</pre>", { from: 2, to: 4 });
    await key("Shift+Tab");
    assert.equal(await page.evaluate(() => editor.getText()), " ab");
    await setup("<p></p>");
    await paste("{");
    assert.match(await page.evaluate(() => editor.getText()), /a[\s\S]*b/);
  }
  return rows;
}
browser("code-block", program, inspect, {}, ["current"]).catch(fail);
