"use strict";
const assert = require("node:assert/strict");
const { build } = require("esbuild");
const { compare } = require("./browser.cjs");
const { names } = require("./release.cjs");
const reference = `
import StarterKit from "@tiptap/starter-kit";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { TextAlign } from "@tiptap/extension-text-align";
import { Underline } from "@tiptap/extension-underline";
import { Highlight } from "@tiptap/extension-highlight";
import { Image } from "@tiptap/extension-image";
import { Typography } from "@tiptap/extension-typography";
import { Superscript } from "@tiptap/extension-superscript";
import { Subscript } from "@tiptap/extension-subscript";
import { Link } from "@tiptap/extension-link";
const extensions=[StarterKit.configure({link:false,underline:false,trailingNode:false}),
 TextAlign.configure({types:["heading","paragraph"]}),Underline,TaskList,
 TaskItem.configure({nested:true}),Highlight.configure({multicolor:true}),Image,
 Typography,Superscript,Subscript,Link.extend({inclusive:false}).configure({openOnClick:false})];
`;
const program = `
import {Editor} from "@tiptap/core";
import {closeHistory} from "@tiptap/pm/history";
const logs=[];
const editor=window.editor=new Editor({extensions,element:document.querySelector("main"),onUpdate(){logs.push(editor.getHTML())}});
const rows=[];
const take=()=>rows.push([editor.getHTML(),editor.getJSON(),editor.state.selection.from,editor.state.selection.to]);
const silent=(value)=>editor.chain().setContent(value,{emitUpdate:false}).setMeta('addToHistory',false).run();
const html='<h2 style="text-align: center">Series</h2><p><em><strong>π</strong></em><u>line</u><s>x</s> <code>1+2</code><sub>i</sub><sup>2</sup><mark>bounds</mark></p><pre><code class="language-sh">  echo a\\n  echo b</code></pre><blockquote><p><em>Test</em></p></blockquote>';
silent(html);take();
silent(editor.getJSON());take();
if (logs.length || editor.can().undo()) throw Error("content load changed history");
silent('<p>Check</p>');
editor.commands.setTextSelection(2);
for (const key of ['codeBlock','blockquote']){
 const apply=()=>key==='codeBlock'?editor.commands.toggleNode(key,'paragraph'):editor.commands.toggleWrap(key);
 if(!apply()||!editor.isActive(key))throw Error(key);
 take();editor.view.dispatch(closeHistory(editor.state.tr));apply();take();
}
editor.commands.undo();take();editor.commands.redo();take();
silent('<p>first</p><p>next</p>');
editor.chain().setTextSelection({from:1,to:11}).toggleTaskList().run();
let end=0;editor.state.doc.descendants((n,pos)=>{if(n.text==='next')end=pos+1});
if(!end||!editor.chain().setTextSelection(end).sinkListItem("taskItem").run())throw Error("nested task");
take();
editor.commands.setImage({src:"/diagram.png",alt:"Proof"});take();
silent('<p>Lemma</p>');
editor.chain().setTextSelection({from:1,to:6}).setLink({href:"https://example.org/lemma"}).run();take();
window.rows=rows;
`;
async function inspect(browser, root, _, candidate) {
  const contents =
    (candidate ? 'import {extensions} from "./editor.mjs";' : reference) +
    program;
  const bundle = await build({
    stdin: { contents, resolveDir: candidate ? process.env.VPM_INSTALL : root },
    bundle: true,
    write: false,
    metafile: true,
    platform: "browser",
  });
  if (candidate)
    for (const pkg of names)
      assert.ok(
        Object.keys(bundle.metafile.inputs).some((p) =>
          p.includes(pkg + "/index.mjs"),
        ),
        pkg,
      );
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.text().includes("Duplicate extension")) errors.push(e.text());
  });
  try {
    await page.setContent("<main></main>");
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    assert.deepEqual(errors, []);
    const result = await page.evaluate(() => window.rows);
    assert.equal(result.length, 11);
    assert.match(result.at(-1)[0], /href="https:\/\/example.org\/lemma"/);
    assert.match(result.at(-2)[0], /diagram\.png/);
    await page.evaluate(() => window.editor.destroy());
    return result;
  } finally {
    await page.close();
  }
}
compare([], inspect, ["current"]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
