"use strict";
const { chromium } = require("playwright-core");
const { build } = require("esbuild");
const fs = require("node:fs"),
  path = require("node:path");
const assert = require("node:assert/strict");
async function compile(file, own, mode, extra = []) {
  const temp = fs.mkdtempSync(path.join(__dirname, "node_modules/.editor-"));
  try {
    const aliases = {};
    if (own) {
      for (const name of [
        "vtiptap-pm",
        "vprosemirror-gapcursor",
        "vprosemirror-dropcursor",
        ...extra,
      ]) {
        const dir = path.resolve(__dirname, "../../packages", name);
        const dest = path.join(temp, "node_modules", name);
        fs.mkdirSync(dest, { recursive: true });
        for (const file of [
          "package.json",
          ...require(dir + "/package.json").files,
        ])
          fs.copyFileSync(path.join(dir, file), path.join(dest, file));
        if (name.startsWith("vtiptap-"))
          aliases["@tiptap/" + name.slice(8)] = name;
      }
    }
    const result = await build({
      absWorkingDir: temp,
      entryPoints: [path.resolve(__dirname, file)],
      write: false,
      alias: aliases,
      format: "iife",
      bundle: true,
      jsx: "automatic",
      metafile: true,
      define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    });
    if (own) {
      for (const key of Object.keys(result.metafile.inputs)) {
        assert.doesNotMatch(
          key,
          /node_modules\/(?:@tiptap\/(pm|react)|prosemirror-(gapcursor|dropcursor|changeset|inputrules))\//,
        );
      }
    }
    return result.outputFiles[0].text;
  } finally {
    fs.rmSync(temp, { force: true, recursive: true });
  }
}
async function compare(file, exercise, extra = []) {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find(fs.existsSync);
  assert.ok(executablePath, "Set CHROME_BIN");
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    for (const mode of ["production", "development"]) {
      let baseline;
      for (const own of [false, true]) {
        const code = await compile(file, own, mode, extra);
        const page = await browser.newPage();
        page.setDefaultTimeout(6000);
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (msg) => {
          if (msg.type() === "error") errors.push(msg.text());
        });
        await page.route("**/*", (r) => r.abort());
        await page.setContent("<!doctype html><body><main></main></body>");
        try {
          await page.addScriptTag({ content: code });
          const actual = await exercise(page, own);
          if (own) assert.deepEqual(actual, baseline);
          else baseline = actual;
          assert.deepEqual(errors, []);
          console.log(
            mode,
            own ? "VPM" : "control",
            Object.keys(actual).length,
            "observations",
          );
        } finally {
          if (errors.length) console.error(errors);
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
module.exports = { compare };
