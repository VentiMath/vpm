"use strict";
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const { chromium } = require("playwright-core");
const esbuild = require("esbuild");
const { stage, title, tag, original, pkg, pinned } = require("./host.cjs");

async function bundle(root, names, candidate) {
  const imports = names
    .map(
      (name) =>
        "import {" +
        title(name) +
        "} from " +
        JSON.stringify(candidate ? pkg(name) : original(name)) +
        ";",
    )
    .join("\n");
  const code =
    imports +
    `
 import {Editor} from "@tiptap/core"
 import StarterKit from "@tiptap/starter-kit"
 import {closeHistory} from "@tiptap/pm/history"
 const editor = new Editor({
 element:document.querySelector("main"),extensions:[StarterKit,${names.map(title)}],
 content:"<p>n2</p>"
 })
 window.editor=editor
 window.endGroup=()=>editor.view.dispatch(closeHistory(editor.state.tr))
 for(const button of document.querySelectorAll("button")){
 button.onclick=()=>{
 if(editor.isActive("codeBlock")||!editor.can().toggleMark(button.id))return
 editor.chain().focus().toggleMark(button.id).run()
 }
 }
 `;
  const result = await esbuild.build({
    stdin: { contents: code, resolveDir: root },
    bundle: true,
    write: false,
    platform: "browser",
    target: "chrome110",
    format: "iife",
  });
  return result.outputFiles[0].text;
}
async function observe(browser, root, names, candidate) {
  const page = await browser.newPage();
  const errors = [],
    rows = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.setContent(
      "<main></main>" +
        names.map((n) => '<button id="' + n + '">' + n + "</button>").join(""),
    );
    await page.addScriptTag({ content: await bundle(root, names, candidate) });
    const mod = await page.evaluate(() =>
      /Mac/.test(navigator.platform) ? "Meta" : "Control",
    );
    async function select() {
      await page.evaluate(() => {
        editor.commands.setContent("<p>n2</p>");
        editor.chain().focus().setTextSelection({ from: 2, to: 3 }).run();
      });
    }
    async function snapshot(name) {
      const r = await page.evaluate(
        (n) => ({
          html: editor.getHTML(),
          json: editor.getJSON(),
          active: editor.isActive(n),
          can: editor.can().toggleMark(n),
          selected: [editor.state.selection.from, editor.state.selection.to],
        }),
        name,
      );
      rows.push(r);
      return r;
    }
    for (const name of names) {
      const html = "<p>n<" + tag(name) + ">2</" + tag(name) + "></p>";
      await select();
      assert.equal((await snapshot(name)).can, true);
      await page.click("#" + name);
      await page.waitForFunction(() => editor.isFocused);
      const first = await snapshot(name);
      assert.equal(first.html, html);
      assert.ok(first.active);
      assert.deepEqual(first.selected, [2, 3]);
      await page.click("#" + name);
      assert.equal((await snapshot(name)).html, "<p>n2</p>");
      await select();
      await page.waitForFunction(() => editor.isFocused);
      const key = mod + "+" + (name === "subscript" ? "," : ".");
      await page.keyboard.press(key);
      assert.equal((await snapshot(name)).html, html);
      await page.keyboard.press(key);
      assert.ok(!(await snapshot(name)).active);
      await page.evaluate((label) => {
        editor
          .chain()
          .setTextSelection({ from: 2, to: 3 })
          ["set" + label]()
          .run();
      }, title(name));
      assert.equal((await snapshot(name)).html, html);
      await page.evaluate(
        (label) => editor.commands["unset" + label](),
        title(name),
      );
      assert.equal((await snapshot(name)).html, "<p>n2</p>");
      await page.evaluate((n) => {
        editor.commands.setTextSelection(3);
        editor.chain().toggleMark(n).insertContent("3").run();
      }, name);
      assert.ok((await snapshot(name)).html.includes("<" + tag(name) + ">3"));
      const alignment = name === "subscript" ? "sub" : "super";
      for (const text of [
        html,
        '<p>n<span style="vertical-align:' + alignment + '">2</span></p>',
        "<p><strong>" + html.slice(3, -4) + "</strong> π</p>",
        '<p>n<span style="vertical-align:baseline">2</span></p>',
      ]) {
        await page.evaluate((text) => editor.commands.setContent(text), text);
        const stored = await snapshot(name);
        await page.evaluate(
          (json) => editor.commands.setContent(json),
          stored.json,
        );
        assert.equal((await snapshot(name)).html, stored.html);
        if (text.includes("vertical-align:" + alignment))
          assert.equal(stored.html, html);
      }
      await select();
      await page.evaluate((value) => {
        const data = new DataTransfer();
        data.setData(
          "text/html",
          '<span style="vertical-align:' + value + '">2</span>',
        );
        data.setData("text/plain", "2");
        editor.view.dom.dispatchEvent(
          new ClipboardEvent("paste", {
            bubbles: true,
            cancelable: true,
            clipboardData: data,
          }),
        );
      }, alignment);
      assert.equal((await snapshot(name)).html, html);
      await page.evaluate(() =>
        editor.commands.setContent("<pre><code>n2</code></pre>"),
      );
      const code = await snapshot(name);
      assert.ok(await page.evaluate(() => editor.isActive("codeBlock")));
      await page.click("#" + name);
      assert.equal((await snapshot(name)).html, code.html);
    }
    if (names.length === 2) {
      await page.evaluate(() =>
        editor.commands.setContent("<p>H<sub>2</sub>O + x<sup>2</sup></p>"),
      );
      const saved = await snapshot(names[0]);
      assert.equal(saved.html, "<p>H<sub>2</sub>O + x<sup>2</sup></p>");
      await page.evaluate((s) => editor.commands.setContent(s), saved.html);
      assert.deepEqual((await snapshot(names[1])).json, saved.json);
      await select();
      // Separate edits explicitly so undo never depends on machine speed.
      const toggles = [];
      for (const name of names) {
        await page.evaluate(() => window.endGroup());
        await page.click("#" + name);
        const change = await snapshot(name);
        assert.ok(change.active);
        toggles.push(change);
      }
      assert.notEqual(toggles[0].html, toggles[1].html);
      assert.ok(await page.evaluate(() => editor.commands.undo()));
      assert.deepEqual((await snapshot(names[0])).json, toggles[0].json);
      assert.ok(await page.evaluate(() => editor.commands.redo()));
      assert.deepEqual((await snapshot(names[0])).json, toggles[1].json);
    }
    await page.evaluate(() => editor.destroy());
    assert.deepEqual(errors, []);
    return rows;
  } finally {
    await page.close();
  }
}
async function compare(names, inspect, tiers = ["app","current"]) {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find((p) => fs.existsSync(p));
  if (!executablePath)
    throw Error("Set CHROME_BIN to run the editor comparison");
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const tier of tiers) {
      const ctx = stage(tier, names);
      try {
        const expected = await inspect(
          browser,
          pinned(tier),
          names,
          false,
          tier,
        );
        const actual = await inspect(browser, ctx.temp, names, true, tier);
        assert.deepEqual(actual, expected);
        console.log(
          tier,
          names.join("+"),
          actual.length,
          "editor states match in Chrome",
        );
      } finally {
        ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
}
if (require.main === module)
  compare(process.argv.slice(2), observe).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = { observe, compare };
