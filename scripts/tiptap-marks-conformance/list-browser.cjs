"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
window.editor=new Editor({element:document.querySelector("main"),extensions:[
 StarterKit.configure({bulletList:false,orderedList:false,listKeymap:false,listItem:false,trailingNode:false}),
 Subject.BulletList, Subject.OrderedList, Subject.ListItem, Subject.ListKeymap,TaskList,TaskItem.configure({nested:true})
]});
window.reset=(html,label,after)=>{
 editor.commands.setContent(html);
 let at=1;
 if(label)editor.state.doc.descendants((n,p)=>{if(n.text===label)at=p+(after?n.nodeSize:0)});
 editor.commands.setTextSelection(at);editor.view.focus();
};
`;
async function inspect(page) {
  const rows = [];
  const reset = (html, label, after) =>
    page.evaluate((args) => window.reset(...args), [html, label, after]);
  async function snap(label) {
    const state = await page.evaluate(() => {
      const { doc, selection } = editor.state;
      doc.check();
      return {
        html: editor.getHTML(),
        json: doc.toJSON(),
        selection: selection.toJSON(),
        text: doc.textContent,
      };
    });
    rows.push([label, state]);
    return state;
  }
  const samples = [
    "<ul><li>A</li><li>B</li><li>C</li></ul>",
    "<ol><li>A<ol><li>B</li><li>C</li></ol></li><li>D</li></ol>",
    "<ul><li>A</li><li>B<ul><li>C</li></ul></li></ul>",
    "<ul><li>A<p>B</p></li><li>C</li></ul><p>D</p>",
    "<p>A</p><ul><li>B</li><li>C</li></ul><p>D</p>",
    "<ul><li>A<ul><li>B</li></ul></li><li>C<ul><li>D</li></ul></li></ul>",
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="true">A</li><li data-type="taskItem">B</li></ul>',
  ];
  for (const [i, html] of samples.entries()) {
    for (const label of "ABCD") {
      if (!html.includes(label)) continue;
      for (const key of ["Delete", "Backspace", "Tab", "Shift+Tab", "Enter"]) {
        await reset(html, label, key === "Delete");
        await page.keyboard.press(key);
        const row = await snap([i, label, key]);
        assert.equal(row.text, html.replace(/<[^>]*>/g, ""));
      }
    }
  }
  for (const html of [
    '<ol start="4" type="A"><li>Test</li></ol>',
    '<ol style="list-style-type:lower-roman"><li>Proof</li></ol>',
    '<ol type="1" start="0"><li>A</li></ol>',
  ]) {
    await reset(html);
    await snap("HTML");
  }
  for (const prefix of ["* ", "- ", "+ ", "1. ", "3. "]) {
    await reset("<p></p>");
    await page.keyboard.type(prefix + "Proof");
    const row = await snap("input " + prefix);
    assert.equal(row.text, "Proof");
  }
  for (const marker of ["- ", "1. "]) {
    await reset("<p></p>");
    await page.keyboard.type(marker);
    await page.keyboard.press("Backspace");
    assert.equal((await snap("undo marker")).text, marker);
  }
  const mod = await page.evaluate(() =>
    /Mac/.test(navigator.platform) ? "Meta" : "Control",
  );
  for (const n of [7, 8, 9]) {
    await reset("<p>A</p>", "A");
    await page.keyboard.press(mod + "+Shift+" + n);
    const row = await snap("shortcut " + n);
    assert.equal(
      row.json.content[0].type,
      ["orderedList", "bulletList", "taskList"][n - 7],
    );
  }
  for (const text of [
    "A. α\nB. β",
    "1. first\n2. second",
    "i. first\nii. second",
    "3) third\n4) fourth",
    "1. one\n3. three",
  ]) {
    await reset("<p></p>");
    await page.evaluate((v) => {
      const data = new DataTransfer();
      data.setData("text/plain", v);
      editor.view.dom.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    }, text);
    await snap("paste " + text);
  }
  return rows;
}
browser(
  "list",
  program,
  inspect,
  { "task-item": "TaskItem", "task-list": "TaskList" },
  ["current"],
  true,
).catch(fail);
