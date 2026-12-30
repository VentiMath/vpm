"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
import {TaskList} from "@tiptap/extension-task-list"
const html='<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Check</p></li><li data-type="taskItem" data-checked="false"><p>Next</p></li></ul><p></p>'
window.reset=(options={},editable=true,content=html)=>{
 window.editor?.destroy()
 window.editor=new Editor({element:document.querySelector("main"),content,editable,
   extensions:[kit,TaskList,Subject.configure({nested:true,...options})]})
}
window.cursor=(prefix)=>{
 let pos
 editor.state.doc.descendants((node,start)=>{
  if(node.isText && node.text.startsWith(prefix))pos=start+node.text.length
 })
 if(pos===undefined)throw Error("Text not found: "+prefix)
 editor.chain().focus().setTextSelection(pos).run()
}
reset()
`;
async function observe(page, tier, candidate) {
  const rows = [];
  async function snap(tag) {
    const state = await page.evaluate(() => ({
      html: editor.getHTML(),
      json: editor.getJSON(),
      items: [...editor.view.dom.querySelectorAll("li")].map((li) => [
        li.dataset.checked,
        li.querySelector(":scope > label > input[type=checkbox]").checked,
        !!li.querySelector(":scope > label > input + span"),
        !!li.querySelector(":scope > div > p"),
      ]),
    }));
    rows.push([tag, state]);
    return state;
  }
  const initial = await snap("before");
  assert.deepEqual(initial.items, [
    ["true", true, true, true],
    ["false", false, true, true],
  ]);
  const check = page.locator("li input").first();
  if (candidate || tier === "current")
    assert.equal(
      await check.getAttribute("aria-label"),
      "Task item checkbox for Check",
    );
  if (candidate)
    assert.equal(
      await page
        .locator("li label span")
        .first()
        .evaluate((x) => x.style.position),
      "",
    );
  await check.click();
  assert.equal(
    (await snap("toggle")).json.content[0].content[0].attrs.checked,
    false,
  );
  await page.evaluate(() => editor.commands.undo());
  assert.deepEqual((await snap("undo")).json, initial.json);
  await page.evaluate(() => editor.commands.redo());
  await snap("redo");
  await page.evaluate(() => cursor("Next"));
  await page.locator(".ProseMirror").focus();
  await page.keyboard.press("Tab");
  const nested = await snap("indent");
  assert.equal(nested.json.content[0].content[0].content[1].type, "taskList");
  if (candidate)
    assert.equal(
      await check.getAttribute("aria-label"),
      "Task item checkbox for Check",
    );
  await page.locator("li li input").click();
  const toggled = await snap("nested checkbox");
  assert.equal(toggled.items[1][1], true);
  await page.evaluate((html) => editor.commands.setContent(html), toggled.html);
  assert.deepEqual((await snap("reload")).json, toggled.json);
  await page.evaluate(() => cursor("Next"));
  await page.locator(".ProseMirror").focus();
  await page.keyboard.press("Shift+Tab");
  assert.equal((await snap("lift")).json.content[0].content.length, 2);
  await page.keyboard.press("Enter");
  const split = await snap("split checked");
  assert.equal(split.items[2][1], false);
  await page.keyboard.type("Third");
  await snap("edit");
  for (const prefix of ["[ ] ", "[x] ", "[] "]) {
    await page.evaluate(() => reset({}, true, "<p></p>"));
    await page.locator(".ProseMirror").focus();
    await page.keyboard.type(prefix + "Write");
    const hit = await snap(prefix);
    assert.equal(hit.items[0][1], prefix.includes("x"));
  }
  for (const allow of [null, false, true]) {
    await page.evaluate((result) => {
      window.events = [];
      reset(
        result === null
          ? {}
          : {
              onReadOnlyChecked: (node, checked) => {
                events.push([node.textContent, checked]);
                return result;
              },
            },
        false,
      );
    }, allow);
    await check.click();
    const ro = await snap("read-only " + allow);
    assert.equal(ro.items[0][1], allow !== true);
    assert.equal(ro.json.content[0].content[0].attrs.checked, true);
    assert.deepEqual(
      await page.evaluate(() => events),
      allow === null ? [] : [["Check", false]],
    );
  }
  if (candidate) {
    await page.evaluate(() =>
      reset({
        a11y: {
          checkboxLabel: (n, b) => n.textContent + (b ? " done" : " pending"),
        },
      }),
    );
    const old = await check.elementHandle();
    await check.click();
    assert.equal(await check.getAttribute("aria-label"), "Check pending");
    await page.evaluate(() => editor.commands.insertContentAt(3, "A"));
    assert.equal(await check.getAttribute("aria-label"), "ACheck pending");
    await page.evaluate(() => reset());
    await old.evaluate((el) => el.click());
    assert.equal(await check.isChecked(), true);
  }
  return rows;
}
browser("task-item", program, observe).catch(fail);
