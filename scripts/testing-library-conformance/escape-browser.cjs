"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const { buildSync } = require("esbuild");
const { directory } = require("./caller.cjs");
async function main() {
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((s) => s && fs.existsSync(s));
  if (!executablePath) throw Error("Set CHROME_BIN");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage({ offline: true });
    const source = buildSync({
      entryPoints: [directory("vcss-escape") + "/index.cjs"],
      format: "iife",
      globalName: "polyfill",
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await page.evaluate(() => {
      window.hostEscape = CSS.escape;
    });
    await page.addScriptTag({ content: source });
    const result = await page.evaluate(() => {
      if (CSS.escape !== window.hostEscape) throw Error("native replaced");
      for (let i = 0; i <= 65535; i++) {
        const ch = String.fromCharCode(i);
        if (window.polyfill(ch) !== CSS.escape(ch))
          throw Error("UTF-16 unit " + i);
      }
      const input = document.createElement("input");
      document.body.append(input);
      for (const name of [
        "7",
        "-1",
        "--1",
        "3.14",
        "🎲",
        'x"y',
        "a\nb",
        "A B",
        "💡[2]",
        "ø",
        "-",
      ]) {
        input.id = name;
        if (document.querySelector("#" + window.polyfill(name)) !== input)
          throw Error(name);
      }
      return true;
    });
    assert.equal(result, true);
    console.log(
      "Chrome kept CSS.escape, matched every UTF-16 unit and selected all 11 identifiers",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
