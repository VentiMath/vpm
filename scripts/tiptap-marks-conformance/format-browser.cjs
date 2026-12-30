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
  const extensions = names.map((n) =>
    n === "highlight" ? "Highlight.configure({multicolor:true})" : title(n),
  );
  const disable = Object.fromEntries(
    names
      .filter(
        (n) =>
          n === "code" ||
          n === "strike" ||
          (n === "underline" && tier === "current"),
      )
      .map((n) => [n, false]),
  );
  const contents =
    imports +
    `
    import {Editor} from "@tiptap/core";
    import StarterKit from "@tiptap/starter-kit";
    const kit=StarterKit.configure(${JSON.stringify(disable)});
    const editor=window.editor=new Editor({
      element:document.querySelector('main'),
      extensions:[kit,${extensions.join(",")}],
      content:"<p>alpha beta</p>",
    });
    for(const item of document.querySelectorAll("[data-swatch]")){
      item.onclick=()=>{
        const color=item.dataset.swatch;
        const chain=editor.chain().focus();
        if(color==="none")chain.unsetMark("highlight").run();
        else chain.toggleMark("highlight",{color}).run();
      }
    }
    for (const button of document.querySelectorAll("[data-mark]")) {
      const mark=button.id
      button.onclick=()=>{
        if(!editor.isActive("codeBlock") && editor.can().toggleMark(mark))
          editor.chain().focus().toggleMark(mark).run()
      }
    }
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
async function checkHighlight({ page, snap, reset, paste, mod }) {
  const selection = () => snap("highlight");
  const choose = async (color) => {
    await page.click("#" + color);
    await page.waitForFunction(() => editor.isFocused);
    return selection();
  };
  await reset();
  for (const option of ["green", "blue", "red", "purple", "yellow"]) {
    const color = "var(--tt-highlight-" + option + ")";
    const next = await choose(option);
    assert.ok(next.active);
    assert.deepEqual(next.range, [1, 6]);
    assert.equal(next.attrs.color, color);
    assert.ok(next.html.includes('data-color="' + color + '"'));
  }
  const result = await selection();
  await page.evaluate(
    (value) => editor.commands.setContent(value),
    result.html,
  );
  assert.deepEqual((await selection()).json, result.json);
  await page.evaluate(
    (value) => editor.commands.setContent(value),
    result.json,
  );
  assert.equal((await selection()).html, result.html);
  await page.evaluate(() =>
    editor.commands.setTextSelection({ from: 1, to: 6 }),
  );
  assert.equal((await choose("yellow")).active, false);
  await choose("blue");
  await page.click("#underline");
  const mixed = await selection();
  assert.ok(mixed.html.includes("<u>") && mixed.active);
  const cleared = await choose("none");
  assert.ok(!cleared.active);
  assert.equal(cleared.html, "<p><u>alpha</u> beta</p>");
  await reset();
  await page.keyboard.press(mod + "+Shift+h");
  assert.equal((await selection()).html, "<p><mark>alpha</mark> beta</p>");
  await page.keyboard.press(mod + "+Shift+h");
  assert.equal((await selection()).active, false);
  await page.evaluate(() => editor.commands.setHighlight({ color: "#ff0" }));
  assert.equal((await selection()).attrs.color, "#ff0");
  await page.evaluate(() => editor.commands.unsetHighlight());
  assert.equal((await selection()).active, false);
  await page.evaluate(() =>
    editor
      .chain()
      .setTextSelection(6)
      .toggleHighlight({ color: "red" })
      .insertContent("!")
      .run(),
  );
  assert.ok((await selection()).html.includes('data-color="red"'));
  for (const [markup, want] of [
    [
      '<mark data-color="var(--tt-highlight-blue)" style="background-color:red">alpha</mark>',
      "var(--tt-highlight-blue)",
    ],
    ['<mark style="background-color: red">alpha</mark>', "red"],
    ['<strong><mark data-color="#f00">alpha</mark></strong>', "#f00"],
    ["<mark>alpha</mark>", ""],
  ]) {
    await reset();
    await paste(markup);
    const saved = await selection();
    const color = await page.evaluate(
      () =>
        editor.state.doc.firstChild.firstChild.marks.find(
          (m) => m.type.name === "highlight",
        ).attrs.color,
    );
    assert.equal(color, want);
    await page.evaluate(
      (value) => editor.commands.setContent(value),
      saved.html,
    );
    assert.equal((await selection()).html, saved.html);
  }
  await reset();
  await page.keyboard.type("==value==");
  assert.ok((await selection()).html.includes("<mark>value</mark>"));
  await reset();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "==one== and ==two==");
    editor.view.dom.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await page.waitForFunction(
    () => document.querySelectorAll("main mark").length === 2,
    null,
    { timeout: 3000 },
  );
  assert.equal(
    (await selection()).html,
    "<p><mark>one</mark> and <mark>two</mark> beta</p>",
  );
}
async function checkStrike({ page, snap, reset, paste, pasteText, mod }) {
  const read = () => snap("strike");
  await reset();
  await page.click("#strike");
  await page.waitForFunction(() => editor.isFocused);
  const struck = await read();
  assert.ok(struck.active);
  assert.equal(struck.html, "<p><s>alpha</s> beta</p>");
  await page.evaluate(() => editor.commands.undo());
  assert.equal((await read()).active, false);
  await page.evaluate(() => editor.commands.redo());
  assert.equal((await read()).html, struck.html);
  await page.keyboard.press(mod + "+Shift+s");
  assert.equal((await read()).active, false);
  await page.keyboard.press(mod + "+Shift+s");
  assert.equal((await read()).html, struck.html);
  await page.evaluate(() => editor.commands.unsetStrike());
  assert.equal((await read()).active, false);
  await page.evaluate(() => editor.commands.setStrike());
  assert.equal((await read()).html, struck.html);
  for (const tag of ["s", "del", "strike"]) {
    await reset();
    await paste("<" + tag + ">alpha</" + tag + ">");
    assert.equal((await read()).html, struck.html);
  }
  for (const css of ["line-through underline", "underline line-through"]) {
    await reset();
    await paste('<span style="text-decoration:' + css + '">alpha</span>');
    const both = await read();
    assert.deepEqual(
      both.json.content[0].content[0].marks.map((m) => m.type).sort(),
      ["strike", "underline"],
    );
    for (const form of ["html", "json"]) {
      await page.evaluate(
        (value) => editor.commands.setContent(value),
        both[form],
      );
      assert.deepEqual((await read()).json, both.json);
    }
    await page.evaluate(() =>
      editor.chain().setTextSelection({ from: 1, to: 6 }).toggleStrike().run(),
    );
    assert.equal((await read()).html, "<p><u>alpha</u> beta</p>");
  }
  await reset();
  await page.keyboard.type("~~alpha~~");
  assert.equal((await read()).html, struck.html);
  await reset();
  await pasteText("~~one~~ and ~~two~~");
  assert.equal((await read()).html, "<p><s>one</s> and <s>two</s> beta</p>");
  await reset("<pre><code>alpha beta</code></pre>");
  const guard = await read();
  assert.ok(guard.disabled);
  await page.click("#strike");
  assert.equal((await read()).html, guard.html);
}

async function checkCode(
  { page, snap, reset, paste, pasteText, mod },
  tier,
  candidate,
) {
  const read = () => snap("code");
  const marked = "<p><code>alpha</code> beta</p>";
  await reset();
  await page.click("#code");
  await page.waitForFunction(() => editor.isFocused);
  const code = await read();
  assert.equal(code.html, marked);
  assert.ok(code.active);
  assert.equal(
    await page.evaluate(
      () =>
        editor.isActive("code") ||
        editor.isActive("codeBlock") ||
        editor.isActive("imageUpload"),
    ),
    true,
  );
  await page.evaluate(() => editor.commands.undo());
  assert.equal((await read()).active, false);
  await page.evaluate(() => editor.commands.redo());
  assert.equal((await read()).html, marked);
  await page.keyboard.press(mod + "+e");
  assert.equal((await read()).active, false);
  await page.keyboard.press(mod + "+e");
  assert.equal((await read()).html, marked);
  await page.evaluate(() => editor.commands.unsetCode());
  assert.equal((await read()).active, false);
  await page.evaluate(() =>
    editor
      .chain()
      .setUnderline()
      .setStrike()
      .setHighlight({ color: "red" })
      .run(),
  );
  assert.equal((await read()).json.content[0].content[0].marks.length, 3);
  await page.evaluate(() => editor.commands.setCode());
  assert.equal((await read()).html, marked);
  await page.click("#strike");
  assert.equal((await read()).html, marked);
  await reset();
  await paste("<code>**</code> and <code>⌘+B</code> and <code>-&gt;</code>");
  const saved = await read();
  assert.deepEqual(
    saved.json.content[0].content.filter((n) => n.marks).map((n) => n.text),
    ["**", "⌘+B", "->"],
  );
  for (const key of ["json", "html"]) {
    await page.evaluate(
      (value) => editor.commands.setContent(value),
      saved[key],
    );
    assert.deepEqual((await read()).json, saved.json);
  }
  await reset();
  await page.keyboard.type("`alpha`");
  assert.equal((await read()).html, marked);
  await reset();
  await pasteText("`one` and `two`");
  assert.equal(
    (await read()).html,
    "<p><code>one</code> and <code>two</code> beta</p>",
  );
  await reset("<p><code>alpha</code></p>");
  await page.evaluate(() => editor.chain().focus().setTextSelection(6).run());
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("x");
  assert.ok((await read()).html.includes("</code> x"));
  await reset("<pre><code>alpha beta</code></pre>");
  const guard = await read();
  assert.ok(guard.disabled);
  await page.click("#code");
  assert.equal((await read()).html, guard.html);
  for (const prefix of ["(", "x", "π", "🙃"]) {
    for (const mode of ["type", "paste"]) {
      await reset();
      if (mode === "paste") await pasteText(prefix + "`alpha`");
      else {
        await page.keyboard.insertText(prefix);
        await page.keyboard.type("`alpha`");
      }
      const html = await page.evaluate(() => editor.getHTML());
      // 2.27.2 consumes one UTF-16 unit before the delimiter. Keep this
      // control explicit and require intact text for both VPM hosts and v3.
      const kept = tier === "app" && !candidate ? prefix.slice(0, -1) : prefix;
      assert.equal(
        html,
        "<p>" + kept + "<code>alpha</code> beta</p>",
        mode + " after " + prefix,
      );
    }
  }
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
    const palette = names.includes("highlight")
      ? ["green", "blue", "red", "purple", "yellow", "none"]
          .map((id) => {
            const color = id === "none" ? id : "var(--tt-highlight-" + id + ")";
            return (
              '<button id="' +
              id +
              '" data-swatch="' +
              color +
              '">' +
              id +
              "</button>"
            );
          })
          .join("")
      : "";
    await page.setContent(
      "<main></main>" +
        names
          .filter((n) => n !== "highlight")
          .map(
            (n) => '<button data-mark id="' + n + '">' + title(n) + "</button>",
          )
          .join("") +
        palette,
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
    const pasteText = (text) =>
      page.evaluate((value) => {
        const data = new DataTransfer();
        data.setData("text/plain", value);
        editor.view.dom.dispatchEvent(
          new ClipboardEvent("paste", {
            clipboardData: data,
            bubbles: true,
            cancelable: true,
          }),
        );
      }, text);
    const api = { page, snap, reset, paste, pasteText, mod };
    await checkUnderline(api);
    if (names.includes("highlight")) await checkHighlight(api);
    if (names.includes("strike")) await checkStrike(api);
    if (names.includes("code")) await checkCode(api, tier, candidate);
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
