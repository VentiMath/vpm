"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { chromium } = require("playwright-core");
const { resolve } = require("./library.cjs");

function build(line) {
  const file = resolve(line);
  const result = buildSync({
    stdin: {
      contents: `
 const api=require("dom-accessibility-api");
 const {observe}=require("./scenes.cjs");
 const {getByRole,queryByRole}=require("@testing-library/dom");
 const rows=observe(document,api);
 document.body.innerHTML='<div role="dialog" aria-labelledby="title"><h2 id="title">Scratch pad</h2><button aria-label="Undo"><svg aria-hidden="true"><title>Icon</title></svg></button><label>Answer<input aria-describedby="note"></label><p id="note" hidden>Number only</p><button aria-hidden="true">Delete</button></div>';
 const pad=getByRole(document.body,"dialog",{name:"Scratch pad"});
 const query=(role,name)=>getByRole(pad,role,{name});
 const undo=query("button","Undo");
 const observed=[query("heading","Scratch pad").localName,getByRole(pad,"textbox",{name:"Answer",description:"Number only"}).localName,queryByRole(pad,"button",{name:"Delete"})===null];
 undo.onclick=()=>undo.setAttribute("aria-label","Redo");
 undo.click();
 observed.push(query("button","Redo")===undo,queryByRole(pad,"button",{name:"Undo"})===null);
 const style=document.createElement("style");
 style.textContent='button.badge::before{content:"New"}button.badge::after{content:"today"}';
 document.head.appendChild(style);
 const button=document.createElement("button");
 button.className="badge";button.textContent="Lesson";pad.appendChild(button);
 observed.push(api.computeAccessibleName(button,{computedStyleSupportsPseudoElements:true}));
 window.checked={rows,observed};`,
      resolveDir: __dirname,
    },
    bundle: true,
    platform: "browser",
    write: false,
    metafile: true,
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "dom-accessibility-api": file },
  });
  const inputs = Object.keys(result.metafile.inputs);
  if (line === "vpm") {
    assert(inputs.some((s) => s.endsWith("vdom-accessibility-api/index.cjs")));
    assert(!inputs.some((s) => s.includes("/dom-accessibility-api/dist/")));
  }
  return result.outputFiles[0].text;
}
async function run() {
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((f) => f && fs.existsSync(f));
  assert(executablePath, "Set CHROME_BIN");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    let vpm;
    for (const line of [
      "vpm",
      "dom-accessibility-api",
      "dom-matchers",
      "dom-site",
    ]) {
      const page = await browser.newPage({ offline: true });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setContent("<!doctype html><html><body></body></html>");
      await page.addScriptTag({ content: build(line) });
      const data = await page.evaluate(() => window.checked);
      await page.close();
      assert.deepEqual(errors, []);
      assert.deepEqual(data.observed, [
        "h2",
        "input",
        true,
        true,
        true,
        "New Lesson today",
      ]);
      if (line === "vpm") {
        vpm = data;
        continue;
      }
      data.rows.forEach((row, i) => {
        for (const key of Object.keys(row))
          assert.equal(vpm.rows[i][key], row[key], line + " " + i + " " + key);
      });
      console.log(
        "Chrome",
        line,
        data.rows.length,
        "scenes, real Testing Library queries and generated text matched",
      );
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
