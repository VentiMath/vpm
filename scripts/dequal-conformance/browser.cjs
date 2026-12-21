"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { chromium } = require("playwright-core");

const entry = `
import {getByRole,queryByRole,getAllByRole} from "@testing-library/dom";
const form = document.querySelector("form");
const query = (role,name,options={})=>getByRole(form,role,{name,...options}).id;
const button = getByRole(form,"button",{name:"Mock RSVP"});
button.addEventListener("click",()=>{button.textContent="Cancel signup"});
const before=button.id;
button.click();
const cancel=query("button",/cancel/i);
const dialog=getByRole(form,"dialog",{name:"Scratch pad"});
const checkbox=getByRole(form,"checkbox",{checked:true});
window.result=[before,cancel,query("textbox","Notes"),dialog.id,
  getByRole(dialog,"button",{name:"Undo"}).id,checkbox.id,query("combobox","Team"),
  query("heading","Round one",{level:2}),queryByRole(form,"button",{name:"Erase"})===null,
  getAllByRole(form,"button",{hidden:true}).map(b=>b.id)];
`;
const html = `<!doctype html><form>
  <h2 id="round">Round one</h2>
  <button type="button" id="signup">Mock RSVP</button>
  <div role="dialog" aria-label="Scratch pad" id="pad">
    <label>Notes<textarea id="notes"></textarea></label>
    <button id="undo" type="button">Undo</button>
    <button id="erase" type="button" hidden>Erase</button>
  </div>
  <label><input id="check" type="checkbox" checked>Join</label>
  <select id="team" aria-label="Team"><option>Blue</option></select>
</form>`;
function bundle(vpm) {
  const target = process.env.VPM_DEQUAL_INSTALL
    ? createRequire(
        path.resolve(process.env.VPM_DEQUAL_INSTALL, "package.json"),
      ).resolve("vdequal/lite")
    : require.resolve("../../packages/vdequal/lite.cjs");
  const out = buildSync({
    stdin: { contents: entry, resolveDir: __dirname },
    write: false,
    bundle: true,
    platform: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: vpm ? { "dequal/lite": target } : {},
    metafile: true,
  });
  const inputs = Object.keys(out.metafile.inputs);
  assert(inputs.some((s) => s.includes("/aria-query/lib/elementRoleMap.js")));
  assert.equal(
    inputs.some((s) => s.includes("/dequal/lite/")),
    !vpm,
  );
  assert.equal(
    inputs.some((s) => s.endsWith("/vdequal/lite.cjs")),
    vpm,
  );
  assert(!inputs.some((s) => s.endsWith("/vdequal/index.cjs")));
  return out.outputFiles[0].text;
}
async function verify() {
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
    for (const vpm of [false, true]) {
      const code = bundle(vpm);
      const page = await browser.newPage({ offline: true });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setContent(html);
      await page.addScriptTag({ content: code });
      assert.deepEqual(errors, []);
      assert.deepEqual(await page.evaluate(() => window.result), [
        "signup",
        "signup",
        "notes",
        "pad",
        "undo",
        "check",
        "team",
        "round",
        true,
        ["signup", "undo", "erase"],
      ]);
      await page.close();
    }
    console.log(
      "Chrome: 10 Testing Library observations matched in both builds, with only the lite entry bundled.",
    );
  } finally {
    await browser.close();
  }
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
