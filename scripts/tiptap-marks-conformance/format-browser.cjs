"use strict";
const { build } = require("esbuild");
const assert = require("node:assert/strict");
const { pkg, original, title } = require("./host.cjs");
const { compare } = require("./browser.cjs");

async function bundle(root, names, candidate, tier) {
  const imports = names
    .map(
      (n) =>
        "import { " +
        title(n) +
        " } from " +
        JSON.stringify(candidate ? pkg(n) : original(n)) +
        ";",
    )
    .join("\n");
  const extensions = names.map(title);
  const contents =
    imports +
    `
    import {Editor} from "@tiptap/core";
    import StarterKit from "@tiptap/starter-kit";
    const kit=${tier === "current" ? "StarterKit.configure({underline:false})" : "StarterKit"};
    const editor=window.editor=new Editor({
      element:document.querySelector('main'),
      extensions:[kit,${extensions.join(",")}],
      content:"<p>alpha beta</p>",
    });
    const underline = document.querySelector('#underline');
    underline.onclick=()=>{
      if(!editor.isActive("codeBlock") && editor.can().toggleMark("underline"))
        editor.chain().focus().toggleMark("underline").run()
    };
  `;
  const out = await build({
    stdin: { contents, resolveDir: root },
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
  });
  return out.outputFiles[0].text;
}
async function checkUnderline({ page, snap, reset, paste, mod }) {
  await reset();
  assert.equal((await snap()).active, false);
  await page.click("#underline");
  await page.waitForFunction(() => editor.isFocused);
  const underlined = await snap();
  assert.equal(underlined.html, "<p><u>alpha</u> beta</p>");
  assert.deepEqual(underlined.range, [1, 6]);
  assert.equal(underlined.active, true);
  await page.click("#underline");
  await page.waitForFunction(() => editor.isFocused);
  assert.equal((await snap()).html, "<p>alpha beta</p>");
  await page.keyboard.press(mod + "+u");
  assert.equal((await snap()).html, underlined.html);
  await page.keyboard.press(mod + "+u");
  assert.equal((await snap()).active, false);
  await page.evaluate(() => editor.commands.setUnderline());
  assert.equal((await snap()).html, underlined.html);
  await page.evaluate(() => editor.commands.unsetUnderline());
  assert.equal((await snap()).active, false);
  await page.evaluate(() =>
    editor
      .chain()
      .setTextSelection(6)
      .toggleUnderline()
      .insertContent("!")
      .run(),
  );
  assert.equal((await snap()).html, "<p>alpha<u>!</u> beta</p>");
  for (const pair of [
    ["<u>alpha</u>", true],
    ['<span style="text-decoration:underline">alpha</span>', true],
    ['<span style="text-decoration:underline line-through">alpha</span>', true],
    ["<strong><u>alpha</u></strong>", true],
    ['<span style="text-decoration:overline">alpha</span>', false],
  ]) {
    await reset();
    await paste(pair[0]);
    const saved = await snap();
    assert.equal(saved.html.includes("<u>"), pair[1]);
    if (pair[0].includes("line-through")) assert.ok(saved.html.includes("<s>"));
    await page.evaluate((json) => editor.commands.setContent(json), saved.json);
    assert.equal((await snap()).html, saved.html);
  }
  await reset("<pre><code>alpha beta</code></pre>");
  const code = await snap();
  assert.ok(code.disabled);
  await page.click("#underline");
  assert.equal((await snap()).html, code.html);
}
async function observe(browser, root, names, candidate, tier) {
  const page = await browser.newPage();
  const rows = [],
    issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("Duplicate extension"))
      issues.push(m.text());
  });
  try {
    await page.setContent(
      '<main></main><button id="underline">Underline</button>',
    );
    await page.addScriptTag({
      content: await bundle(root, names, candidate, tier),
    });
    assert.deepEqual(issues, []);
    const mod = await page.evaluate(() =>
      /Mac/.test(navigator.platform) ? "Meta" : "Control",
    );
    async function reset(html = "<p>alpha beta</p>") {
      await page.evaluate((input) => {
        editor.commands.setContent(input);
        editor.chain().focus().setTextSelection({ from: 1, to: 6 }).run();
      }, html);
      await page.waitForFunction(() => editor.isFocused);
    }
    const paste = (html) =>
      page.evaluate((markup) => {
        const data = new DataTransfer();
        data.setData("text/html", markup);
        data.setData("text/plain", "alpha");
        editor.view.dom.dispatchEvent(
          new ClipboardEvent("paste", {
            clipboardData: data,
            bubbles: true,
            cancelable: true,
          }),
        );
      }, html);
    async function snap(name = "underline") {
      const row = await page.evaluate(
        (n) => ({
          html: editor.getHTML(),
          json: editor.getJSON(),
          attrs: editor.getAttributes(n),
          active: editor.isActive(n),
          disabled: editor.isActive("codeBlock") || !editor.can().toggleMark(n),
          range: [editor.state.selection.from, editor.state.selection.to],
        }),
        name,
      );
      rows.push(row);
      return row;
    }
    const api = { page, snap, reset, paste, mod };
    await checkUnderline(api);
    await page.evaluate(() => editor.destroy());
    assert.deepEqual(issues, []);
    return rows;
  } finally {
    await page.close();
  }
}
if (require.main === module)
  compare(process.argv.slice(2), observe).catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
module.exports = { observe };
