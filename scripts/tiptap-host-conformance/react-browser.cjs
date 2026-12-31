"use strict";
const assert = require("node:assert/strict");
const { compare } = require("./browser.cjs");
async function exercise(page, own) {
  const wait = (fn) => page.waitForFunction(fn, null, { timeout: 4500 });
  await wait(
    () =>
      window.firstFrame !== undefined &&
      window.editor?.getText() === "abc sample",
  );
  if (own)
    assert.equal(
      await page.evaluate(() => window.firstFrame),
      true,
      "first-frame toolbar",
    );
  const initial = await page.evaluate(() => {
    window.original = editor;
    window.element = editor.view.dom;
    editor.commands.setTextSelection(2);
    return [
      events.length,
      editor.getHTML(),
      editor.view.dom.parentNode.getAttribute("role"),
    ];
  });
  await wait(
    () =>
      document.querySelector("nav button")?.getAttribute("aria-pressed") ===
      "true",
  );
  await page.evaluate(() => editor.commands.setTextSelection(6));
  await wait(
    () =>
      document.querySelector("nav button")?.getAttribute("aria-pressed") ===
      "false",
  );
  await page.evaluate(() => {
    window.redraw("b");
  });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const current = await page.evaluate(() => {
    editor.commands.setTextSelection({ from: 1, to: 4 });
    editor.commands.toggleBold();
    const after = editor.getHTML();
    editor.commands.undo();
    return [
      editor === original,
      editor.view.dom === element,
      events[0][0],
      after,
      editor.getHTML(),
    ];
  });
  assert.deepEqual(initial, [
    0,
    "<p><strong>abc</strong> sample</p>",
    "presentation",
  ]);
  assert.deepEqual(current, [true, true, "b", "<p>abc sample</p>", initial[1]]);
  await page.evaluate(() => {
    editor.commands.insertContentAt(editor.state.doc.content.size, {
      type: "upload",
    });
  });
  const input = page.locator("input");
  await input.waitFor();
  await page.evaluate(() => {
    window.field = document.querySelector("input");
  });
  await input.fill("preserved");
  await page.locator(".upload button").first().click();
  await wait(
    () => document.querySelector(".upload button")?.textContent === "b:changed",
  );
  const portal = await page.evaluate(() => [
    field === document.querySelector("input"),
    field.value,
    !!field.closest("[data-node-view-wrapper]"),
    field.closest(".upload").parentNode ===
      editor.view.nodeDOM(editor.state.doc.content.size - 1),
  ]);
  assert.deepEqual(portal, [true, "preserved", true, true]);
  await page.getByText("Start", { exact: true }).click();
  await page.evaluate(() => {
    editor.commands.setNodeSelection(editor.state.doc.content.size - 1);
  });
  await wait(
    () => document.querySelector(".upload")?.dataset.selected === "true",
  );
  await page.evaluate(() => {
    window.before = events.length;
    window.redraw("c", "<p>next</p>");
  });
  await wait(
    () => !document.querySelector(".upload") && editor.getText() === "next",
  );
  const after = await page.evaluate(() => [
    events.length === before,
    window.late(),
    editor.getHTML(),
  ]);
  assert.deepEqual(after, [true, "gone", "<p>next</p>"]);
  await page.evaluate(() => window.removeEditor());
  await wait(
    () => editor.isDestroyed && !document.querySelector(".ProseMirror"),
  );
  return { initial, current, portal, after, closed: true };
}
compare("react-entry.jsx", exercise, ["vtiptap-react"]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
