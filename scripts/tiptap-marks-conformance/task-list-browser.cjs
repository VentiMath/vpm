"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
const program = `
const editor=window.editor=new Editor({
 element:document.querySelector('main'),extensions:[kit,Subject,TaskItem.configure({nested:true})],
 content:"<p>Check proof</p><p>Check answer</p>"
})
const button=document.createElement("button")
button.textContent="Task list"
button.onclick=()=>editor.chain().focus().toggleList("taskList","taskItem").run()
document.querySelector("nav").append(button)
window.selectText=word=>{
 let pos
 editor.state.doc.descendants((node,start)=>{if(node.isText&&node.text.includes(word))pos=start+node.text.indexOf(word)})
 if(!pos)throw Error(word)
 editor.chain().focus().setTextSelection(pos).run()
}
`;
async function inspect(page) {
  const rows = [];
  const snapshot = async (label) => {
    const state = await page.evaluate(() => ({
      html: editor.getHTML(),
      json: editor.getJSON(),
      enabled: editor.can().toggleList("taskList", "taskItem"),
      active: editor.isActive("taskList"),
      command: editor.can().toggleTaskList(),
      checked: [...editor.view.dom.querySelectorAll("input")].map(
        (el) => el.checked,
      ),
    }));
    assert.equal(state.enabled, state.command);
    rows.push([label, state]);
    return state;
  };
  const button = page.getByRole("button", { name: "Task list" });
  await page.evaluate(() =>
    editor
      .chain()
      .focus()
      .setTextSelection({ from: 1, to: editor.state.doc.content.size - 1 })
      .run(),
  );
  assert.equal((await snapshot("paragraphs")).enabled, true);
  await button.click();
  const wrapped = await snapshot("selected paragraphs");
  assert.equal(wrapped.active, true);
  assert.deepEqual(wrapped.checked, [false, false]);
  await page.locator("li input").last().click();
  assert.deepEqual((await snapshot("toggle second")).checked, [false, true]);
  await page.evaluate(() => selectText("answer"));
  await page.locator(".ProseMirror").focus();
  await page.keyboard.press("Tab");
  const nested = await snapshot("indent");
  assert.equal(nested.json.content[0].content[0].content[1].type, "taskList");
  assert.deepEqual(nested.checked, [false, true]);
  for (const key of ["json", "html"]) {
    await page.evaluate(
      (data) => editor.commands.setContent(data),
      nested[key],
    );
    assert.deepEqual((await snapshot("reload " + key)).json, nested.json);
  }
  await page.evaluate(() => selectText("answer"));
  await page.locator(".ProseMirror").focus();
  await page.keyboard.press("Shift+Tab");
  await snapshot("outdent");
  await page.evaluate(() => editor.chain().selectAll().toggleTaskList().run());
  await snapshot("named command");
  await page.evaluate(() => {
    editor.commands.setContent("<p>Sketch</p>");
    selectText("Sketch");
  });
  await page.locator(".ProseMirror").focus();
  const mod = process.platform === "darwin" ? "Meta" : "Control";
  await page.keyboard.press(mod + "+Shift+9");
  assert.equal((await snapshot("keyboard on")).active, true);
  await page.keyboard.press(mod + "+Shift+9");
  assert.equal((await snapshot("keyboard off")).active, false);
  for (const tag of ["ul", "ol"]) {
    await page.evaluate((tag) => {
      editor.commands.setContent(
        "<" + tag + "><li><p>Step</p></li></" + tag + ">",
      );
      selectText("Step");
    }, tag);
    assert.equal((await snapshot("ordinary " + tag)).active, false);
    await button.click();
    await snapshot("converted " + tag);
  }
  await page.evaluate(() => {
    editor.commands.setContent("<p></p>");
    editor.commands.focus("start");
    const data = new DataTransfer();
    data.setData(
      "text/html",
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked><span></span></label><div><p>First</p><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Next</p></li></ul></div></li></ul>',
    );
    editor.view.dom.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  const pasted = await snapshot("paste nested");
  assert.deepEqual(pasted.checked, [true, false]);
  await page.evaluate(() => {
    editor.commands.setContent("<pre><code>answer</code></pre>");
    selectText("answer");
  });
  await snapshot("code guard");
  return rows;
}
browser("task-list", program, inspect, { "task-item": "TaskItem" }).catch(fail);
