"use strict";
const { build } = require("esbuild");
const assert = require("node:assert/strict");
const { pkg, original, title } = require("./host.cjs");
const { compare } = require("./browser.cjs");

async function observe(browser, root, names, candidate) {
  const imports = names
    .map(
      (n) =>
        "import " +
        title(n) +
        " from " +
        JSON.stringify(candidate ? pkg(n) : original(n)),
    )
    .join("\n");
  const off = Object.fromEntries(names.map((n) => [n, false]));
  const output = await build({
    stdin: {
      resolveDir: root,
      contents:
        imports +
        `
 import {Editor} from '@tiptap/core'
 import StarterKit from '@tiptap/starter-kit'
 const editor=window.editor=new Editor({
  element:document.querySelector("main"),
  extensions:[StarterKit.configure(${JSON.stringify(off)}),${names.map(title).join(",")}],
 })
 for(const n of ${JSON.stringify(names)}){
  const button=document.createElement("button")
  button.id=n
  button.textContent=n
  button.onclick=()=>{
   if(!editor.isActive("codeBlock") && editor.can().toggleMark(n))
    editor.chain().focus().toggleMark(n).run()
  }
  document.querySelector("nav").append(button)
 }
 `,
    },
    bundle: true,
    write: false,
    platform: "browser",
  });
  const page = await browser.newPage(),
    errors = [],
    states = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Duplicate extension")) errors.push(m.text());
  });
  try {
    await page.setContent("<nav></nav><main></main>");
    await page.addScriptTag({ content: output.outputFiles[0].text });
    assert.deepEqual(errors, []);
    const mod = await page.evaluate(() =>
      navigator.platform.includes("Mac") ? "Meta" : "Control",
    );
    const select = async (html = "<p>proof step</p>") => {
      await page.evaluate((value) => {
        editor.commands.setContent(value);
        editor.chain().focus().setTextSelection({ from: 1, to: 6 }).run();
      }, html);
      await page.waitForFunction(() => editor.isFocused);
    };
    const snap = async (name) => {
      const state = await page.evaluate(
        (n) => ({
          html: editor.getHTML(),
          json: editor.getJSON(),
          active: editor.isActive(n),
          disabled: editor.isActive("codeBlock") || !editor.can().toggleMark(n),
          range: [editor.state.selection.from, editor.state.selection.to],
        }),
        name,
      );
      states.push(state);
      return state;
    };
    async function paste(value, type) {
      await page.evaluate(
        ([str, mime]) => {
          const data = new DataTransfer();
          data.setData(mime, str);
          editor.view.dom.dispatchEvent(
            new ClipboardEvent("paste", {
              clipboardData: data,
              cancelable: true,
              bubbles: true,
            }),
          );
        },
        [value, type],
      );
    }
    for (const name of names) {
      const tag = name === "bold" ? "strong" : "em",
        key = mod + "+" + name[0];
      const rule = name === "bold" ? "font-weight:700" : "font-style:italic";
      const reset = name === "bold" ? "font-weight:400" : "font-style:normal";
      const legacy = name[0];
      const formatted = `<p><${tag}>proof</${tag}> step</p>`;
      await select();
      assert.equal((await snap(name)).disabled, false);
      await page.click("#" + name);
      await page.waitForFunction(() => editor.isFocused);
      const applied = await snap(name);
      assert.ok(applied.active);
      assert.equal(applied.html, formatted);
      await page.evaluate(() => editor.commands.undo());
      assert.equal((await snap(name)).active, false);
      await page.evaluate(() => editor.commands.redo());
      assert.equal((await snap(name)).html, formatted);
      await page.keyboard.press(key);
      assert.equal((await snap(name)).active, false);
      await page.keyboard.press(key);
      assert.equal((await snap(name)).html, formatted);
      await page.evaluate((n) => editor.commands["unset" + n](), title(name));
      assert.equal((await snap(name)).active, false);
      await page.evaluate((n) => editor.commands["set" + n](), title(name));
      assert.equal((await snap(name)).html, formatted);
      await page.evaluate(
        (n) =>
          editor
            .chain()
            .setTextSelection(11)
            ["toggle" + n]()
            .insertContent("!")
            .run(),
        title(name),
      );
      assert.ok(
        (await snap(name)).html.includes("<" + tag + ">!</" + tag + ">"),
      );
      for (const html of [
        `<${legacy}>proof</${legacy}>`,
        `<${legacy} style="${rule.split(":")[0]}:normal">proof</${legacy}>`,
        `<span style="${rule}">proof</span>`,
        `<${tag}>a<span style="${reset}">b</span>c</${tag}>`,
        "<strong><em>proof</em></strong>",
      ]) {
        await select();
        await paste(html, "text/html");
        const saved = await snap(name);
        await page.evaluate(
          (json) => editor.commands.setContent(json),
          saved.json,
        );
        assert.equal((await snap(name)).html, saved.html);
      }
      for (const marker of ["*", "_"]) {
        const d = marker.repeat(name === "bold" ? 2 : 1);
        await select();
        await page.keyboard.type(d + "proof" + d);
        assert.equal((await snap(name)).html, formatted);
        await select();
        await paste(d + "one" + d + " and " + d + "two" + d, "text/plain");
        assert.equal(
          (await snap(name)).html,
          `<p><${tag}>one</${tag}> and <${tag}>two</${tag}> step</p>`,
        );
      }
      await select("<pre><code>proof step</code></pre>");
      const code = await snap(name);
      assert.ok(code.disabled);
      await page.click("#" + name);
      assert.equal((await snap(name)).html, code.html);
    }
    if (names.includes("bold") && names.includes("italic")) {
      await select();
      await page.click("#bold");
      await page.evaluate(() =>
        editor.chain().focus().setTextSelection({ from: 3, to: 11 }).run(),
      );
      await page.click("#italic");
      const mixed = await snap("italic");
      assert.ok(mixed.active);
      const spans = mixed.json.content[0].content;
      assert.deepEqual(
        spans.map((n) => n.marks.map((m) => m.type).sort()),
        [["bold"], ["bold", "italic"], ["italic"]],
      );
      for (const key of ["json", "html"]) {
        await page.evaluate(
          (input) => editor.commands.setContent(input),
          mixed[key],
        );
        assert.deepEqual((await snap("bold")).json, mixed.json);
      }
      await page.evaluate(() =>
        editor.chain().focus().setTextSelection({ from: 3, to: 6 }).run(),
      );
      await page.click("#italic");
      assert.ok((await snap("bold")).active);
      assert.equal((await snap("italic")).active, false);
      await select(
        '<p><strong><em>ab<span style="font-style:normal">c</span><span style="font-weight:400">de</span></em></strong> step</p>',
      );
      const reset = await snap("bold");
      assert.deepEqual(
        reset.json.content[0].content
          .slice(0, 3)
          .map((n) => n.marks.map((m) => m.type).sort()),
        [["bold", "italic"], ["bold"], ["italic"]],
      );
      await select();
      await paste("**first** and _second_", "text/plain");
      assert.equal(
        (await snap("italic")).html,
        "<p><strong>first</strong> and <em>second</em> step</p>",
      );
    }
    await page.evaluate(() => editor.destroy());
    assert.deepEqual(errors, []);
    return states;
  } finally {
    await page.close();
  }
}
compare(process.argv.slice(2), observe).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
