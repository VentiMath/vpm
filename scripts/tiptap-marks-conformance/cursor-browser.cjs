"use strict";
const { compare } = require("./browser.cjs");
const { place } = require("./cursor-host.cjs");
const { build } = require("esbuild");
const assert = require("node:assert/strict");
const path = require("node:path");
// Keep each editor in its own browser realm. In particular, only one
// selection class can register a given JSON ID with ProseMirror State.
module.exports = (name, inspect) =>
  compare(
    ["starter-kit"],
    async (instance, root, _, candidate) => {
      const alias = {};
      const targets = name === "gapcursor" ? ["dropcursor", name] : [name];
      if (candidate)
        for (const target of targets) {
          const dir = place(root, target);
          alias["@tiptap/pm/" + target] = path.join(dir, "index.mjs");
        }
      const result = await build({
        alias,
        stdin: {
          resolveDir: root,
          contents: `
 import { Editor } from "@tiptap/core"
 import Kit from "${candidate ? "vtiptap-starter-kit" : "@tiptap/starter-kit"}"
 import { Selection } from "@tiptap/pm/state"
 import { Slice, Fragment } from "@tiptap/pm/model"
 window.start=(content,options={})=>{
   window.editor?.destroy()
   window.editor=new Editor({element:document.querySelector("main"),extensions:[Kit.configure({
    trailingNode:false,link:false,underline:false,dropcursor:{class:"hint",width:3,color:"blue"}, ...options
   })],content})
   window.view=editor.view
 }
 Object.assign(window,{Selection,Slice,Fragment})
 `,
        },
        bundle: true,
        metafile: true,
        write: false,
        platform: "browser",
      });
      const inputs = Object.keys(result.metafile.inputs);
      for (const target of targets) {
        assert.equal(
          inputs.some((x) => x.includes("/vprosemirror-" + target + "/")),
          candidate,
        );
        assert.equal(
          inputs.some((x) => x.includes("/prosemirror-" + target + "/dist/")),
          !candidate,
        );
      }
      const page = await instance.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      try {
        await page.setContent(
          '<main style="position:relative;margin:50px;width:400px"></main>',
        );
        await page.addScriptTag({ content: result.outputFiles[0].text });
        const rows = await inspect(page, candidate);
        await page.evaluate(() => editor.destroy());
        assert.deepEqual(errors, []);
        return rows;
      } finally {
        await page.close();
      }
    },
    ["current"],
  ).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
