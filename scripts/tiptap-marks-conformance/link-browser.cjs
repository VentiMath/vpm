"use strict";
const assert = require("node:assert/strict");
const { browser, fail } = require("./editor-host.cjs");
// Exercise the public extension points used by the application's Link wrapper.
// Selection and Escape belong to the wrapper. Automatic linking belongs to its parent.
const program = `
import {Plugin, TextSelection} from "@tiptap/pm/state";
const local=Subject.extend({
 inclusive:false,
 parseHTML(){return [{tag:'a[href]:not([data-type="button"]):not([href *= "javascript:" i])'}]},
 addProseMirrorPlugins(){
  return [...this.parent(),new Plugin({props:{
   handleKeyDown(view,e){
    if(e.key==="Escape"&&!view.state.selection.empty)editor.commands.focus(view.state.selection.to,{scrollIntoView:false});
    return false;
   },
   handleClick(view,pos){
    const {doc,schema,tr}=view.state, range=getMarkRange(doc.resolve(pos),schema.marks.link);
    if(range)view.dispatch(tr.setSelection(TextSelection.create(doc,range.from,range.to)));
    return false;
   }
  }})];
 }
}).configure({openOnClick:false});
const editor=window.editor=new Editor({element:document.querySelector("main"),extensions:[kit,local],content:"<p>view results now</p>"});
window.open=()=>{throw Error("unexpected navigation")};
window.popover=url=>{
 const {from,to}=editor.state.selection;
 const text=editor.state.doc.textBetween(from,to)||url;
 return editor.chain().focus().extendMarkRange("link")
 .insertContent({type:"text",text,marks:[{type:"link",attrs:{href:url}}]}).run();
};
`;
async function observe(page) {
  const rows = [];
  async function snap(label) {
    const row = await page.evaluate(() => ({
      html: editor.getHTML(),
      doc: editor.getJSON(),
      attrs: editor.getAttributes("link"),
      active: editor.isActive("link"),
      can: editor.can().setLink({ href: "" }),
      range: [editor.state.selection.from, editor.state.selection.to],
    }));
    rows.push({ label, ...row });
    return row;
  }
  async function reset(html = "<p></p>", from = 1, to = from) {
    await page.evaluate(
      ([content, from, to]) => {
        editor.commands.setContent(content);
        editor.commands.setTextSelection({ from, to });
        editor.view.focus();
      },
      [html, from, to],
    );
  }
  async function paste(text, html) {
    await page.evaluate(
      ([text, html]) => {
        const data = new DataTransfer();
        data.setData("text/plain", text);
        if (html) data.setData("text/html", html);
        editor.view.dom.dispatchEvent(
          new ClipboardEvent("paste", {
            clipboardData: data,
            bubbles: true,
            cancelable: true,
          }),
        );
      },
      [text, html],
    );
  }
  async function selectLink(fraction) {
    // Distinct points prevent the editor from treating the second and third
    // clicks as word- and paragraph-selection gestures.
    const anchor = page.locator("main a");
    const { width, height } = await anchor.boundingBox();
    await anchor.click({ position: { x: width * fraction, y: height / 2 } });
    await page.waitForFunction(
      () =>
        editor.state.selection.from === 6 && editor.state.selection.to === 13,
      undefined,
      { timeout: 2500 },
    );
  }
  await reset("<p>view results now</p>", 6, 13);
  assert.equal((await snap("enabled")).can, true);
  await page.evaluate(() => popover("https://example.org/results"));
  assert.match(
    (await snap("add")).html,
    /href="https:\/\/example.org\/results"/,
  );
  await selectLink(0.2);
  const selected = await snap("click");
  assert.deepEqual(selected.range, [6, 13]);
  assert.equal(selected.attrs.href, "https://example.org/results");
  await page.evaluate(() => popover("/contest"));
  await snap("edit");
  await selectLink(0.8);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => editor.state.selection.empty, undefined, {
    timeout: 2500,
  });
  assert.deepEqual((await snap("escape")).range, [13, 13]);
  await selectLink(0.3);
  await page.evaluate(() =>
    editor
      .chain()
      .focus()
      .unsetMark("link", { extendEmptyMarkRange: true })
      .setMeta("preventAutolink", true)
      .run(),
  );
  assert.equal((await snap("remove")).html, "<p>view results now</p>");
  await reset();
  await page.evaluate(() => popover("https://example.org/"));
  await snap("insert at cursor");
  await reset(
    '<p><a href="https://example.com">One</a> <a data-type="button" href="/a">Button</a> <a href="javascript:alert(1)">Blocked</a></p>',
    2,
  );
  const saved = await snap("parse");
  assert.equal(saved.html.match(/<a /g).length, 1);
  await page.evaluate((doc) => editor.commands.setContent(doc), saved.doc);
  assert.equal((await snap("json")).html, saved.html);
  await reset("<p>name of resource</p>", 1, 5);
  await paste("https://example.org/path?q=one#two");
  await snap("paste over selection");
  for (const text of [
    "See https://example.org/path, then https://ventimath.com/ok.",
    "www.example.org",
    "person@example.org",
    "javascript:alert(1)",
  ]) {
    await reset();
    await paste(text);
    await snap("paste " + text);
  }
  await reset();
  await paste(
    "a title",
    '<p><a href="/ref" target="_self" rel="author" class="math">a title</a></p>',
  );
  await snap("html paste");
  for (const text of [
    "https://example.org/page ",
    "example.org ",
    "person@example.org ",
    "(https://example.org/abc) ",
    "test.invalidlocal ",
  ]) {
    await reset();
    await page.keyboard.type(text);
    await snap("type " + text);
  }
  await reset("<pre><code>x</code></pre>", 2);
  await page.keyboard.type(" https://example.com ");
  assert.doesNotMatch((await snap("code")).html, /<a /);
  await reset();
  await page.keyboard.type("https://ventimath.com");
  await page.keyboard.press("Enter");
  await snap("newline");
  await reset("<p>editable</p>", 1, 9);
  await page.evaluate(() => editor.commands.setLink({ href: "/first" }));
  await snap("set");
  await page.evaluate(() => editor.commands.toggleLink({ href: "/first" }));
  await snap("toggle");
  assert.equal(
    await page.evaluate(() =>
      editor.commands.setLink({ href: "java\tscript:alert(1)" }),
    ),
    false,
  );
  await snap("reject");
  await page.evaluate(() => editor.commands.unsetLink());
  await snap("unset");
  await page.evaluate(() => editor.commands.setLink({ href: "/undo" }));
  await page.evaluate(() => editor.commands.undo());
  await snap("undo");
  await page.evaluate(() => editor.commands.redo());
  await snap("redo");
  return rows;
}
browser("link", program, observe).catch(fail);
