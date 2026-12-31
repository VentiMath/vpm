"use strict";
const assert = require("node:assert/strict");
const editing = require("../tiptap-host-conformance/editing.cjs");
const { build } = require("esbuild");
const { compare } = require("./browser.cjs");
async function exercise(browser, root, names, candidate) {
  const source = candidate ? "vtiptap-starter-kit" : "@tiptap/starter-kit";
  const contents = `
 import {Editor} from '@tiptap/core';
 import {StarterKit} from "${source}";
 import {closeHistory} from '@tiptap/pm/history';
 const rows=[];
 const editor=window.editor=new Editor({element:document.querySelector('main'), extensions:[StarterKit.configure({trailingNode:false})], onUpdate:()=>window.updates++});
 window.updates=0;
 window.take=()=>{editor.state.doc.check();rows.push([editor.getHTML(),editor.getJSON(),editor.state.selection.from,editor.state.selection.to])};
 window.rows=rows;
 window.reset=(content,cursor=1)=>{
 editor.chain().setContent(content,{emitUpdate:false}).setMeta('addToHistory',false).setTextSelection(cursor).run();
 editor.view.dispatch(closeHistory(editor.state.tr));
 };
 reset('<h2>Example</h2><p><strong>a</strong><em>b</em><s>c</s><u>d</u><code>x</code><br>Proof</p><hr><blockquote><p>Note</p></blockquote><pre><code>  math</code></pre>');
 take(); reset(editor.getJSON());take();
 if(updates||editor.can().undo())throw Error('silent load');
 reset('<p>one</p><p>two</p>');
 editor.chain().setTextSelection({from:1,to:7}).toggleOrderedList().run();take();
 let pos;editor.state.doc.descendants((n,x)=>{if(n.text==='two')pos=x+1});
 if(!editor.chain().setTextSelection(pos).sinkListItem('listItem').run())throw Error('indent');
 take();editor.commands.liftListItem('listItem');take();
 editor.commands.toggleBulletList();take();
 reset('<p>Proof</p><h2>Second</h2>',6);
 editor.commands.setHorizontalRule();take();editor.commands.undo();take();editor.commands.redo();take();
 reset('<p>Example</p>');
 editor.chain().setTextSelection({from:1,to:8}).setLink({href:"https://example.org"}).run();take();
 reset('<p></p>');editor.commands.focus();
 `;
  const local = candidate && process.env.VPM_EDITING === "1";
  const result = await build({
    alias: local ? editing.aliases(require("./host.cjs").pinned("current")) : undefined,
    stdin: {
      contents,
      resolveDir: (candidate && process.env.VPM_INSTALL) || root,
    },
    bundle: true,
    write: false,
    platform: "browser",
    metafile: true,
  });
  if (local) editing.verify(Object.keys(result.metafile.inputs));
  if (candidate)
    assert.ok(
      !Object.keys(result.metafile.inputs).some((n) =>
        n.includes("@tiptap/starter-kit/"),
      ),
    );
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Duplicate extension")) errors.push(m.text());
  });
  try {
    await page.setContent("<main></main>");
    await page.addScriptTag({ content: result.outputFiles[0].text });
    assert.deepEqual(errors, []);
    await page.waitForFunction(() => editor.isFocused);
    await page.keyboard.type("## Title");
    await page.evaluate(() => window.take());
    await page.keyboard.press("Enter");
    await page.keyboard.type("---");
    await page.evaluate(() => window.take());
    await page.keyboard.type("A");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("B");
    await page.evaluate(() => window.take());
    const markers = await require("./list-paste.cjs")(page);
    const rows = await page.evaluate(() => {
      editor.destroy();
      return window.rows;
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(rows[0], rows[1]);
    assert.match(rows[3][0], /<ol>.*<ol>/);
    assert.equal(rows[6][0], "<p>Proof</p><hr><h2>Second</h2>");
    assert.deepEqual(rows[6], rows[8]);
    assert.match(rows[9][0], /href=/);
    assert.equal(rows[10][0], "<h2>Title</h2>");
    assert.match(rows[11][0], /<hr>/);
    assert.match(rows[12][0], /A<br>B/);
    return rows.concat(markers);
  } finally {
    await page.close();
  }
}
compare(["starter-kit"], exercise, ["current"]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
