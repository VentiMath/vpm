"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
window.start = (options={},textDirection="ltr")=>{
 window.editor?.destroy()
 window.editor=new Editor({element:document.querySelector("main"),extensions:[kit, Subject.configure(options)],textDirection,content:"<p></p>"})
 editor.commands.focus("end")
}
start()
`;
async function observe(page, tier) {
  const rows = [];
  const record = async (tag) => {
    const r = await page.evaluate(() => [
      editor.getText(),
      editor.getHTML(),
      editor.getJSON(),
      editor.state.selection.from,
    ]);
    rows.push([tag, ...r]);
    return r[0];
  };
  const type = async (text, options = {}, dir = "ltr") => {
    await page.evaluate(([opts, d]) => start(opts, d), [options, dir]);
    await page.locator(".ProseMirror").focus();
    await page.keyboard.type(text);
    return record(text);
  };
  assert.equal(
    await type(`He said "it's done"... --`),
    "He said “it’s done”… —",
  );
  await page.keyboard.press("Backspace");
  assert.equal(await record("undo input rule"), "He said “it’s done”… --");
  assert.equal(
    await type("2 x 3 != 4x5 +/- x^2 -> y^3 <- z"),
    "2 × 3 ≠ 4×5 ± x² → y³ ← z",
  );
  await type("1/2 1/4 3/4 11/2 1/20 1/2");
  await type("(c) (tm) (r) (sm) <<x>>");
  await type("x--y 5x7...", {
    emDash: false,
    multiplication: "·",
    ellipsis: "!!",
  });
  await type("a");
  await page.evaluate(() => editor.chain().clearContent().setCodeBlock().run());
  await page.keyboard.type("3x4 -> x^2...");
  assert.equal((await record("code")).trimEnd(), "3x4 -> x^2...");
  await page.evaluate(() =>
    editor.commands.setContent("<p>3x4 -&gt; x^2...</p>"),
  );
  assert.equal(await record("saved HTML"), "3x4 -> x^2...");
  await page.evaluate(() => {
    editor.chain().clearContent().setParagraph().run();
    const data = new DataTransfer();
    data.setData("text/plain", "3x4 -> x^2...");
    editor.view.dom.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  assert.equal(await record("paste"), "3x4 -> x^2...");
  await page.evaluate(() => editor.chain().clearContent().setBold().run());
  await page.keyboard.type("5x6...");
  const value = await record("bold");
  assert.equal(value, "5×6…");
  assert.match(rows.at(-1)[2], /<strong>/);
  if (tier === "current") {
    await type('"word"', {}, "rtl");
    await type(
      '"word"',
      { doubleQuotes: { rtl: { open: "»", close: "«" } } },
      "rtl",
    );
  }
  return rows;
}
browser("typography", program, observe).catch(fail);
