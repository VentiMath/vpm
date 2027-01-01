"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const installed = require("../testing-library-conformance/installed.cjs");

module.exports = async function check(dir, manager, run, installOnly = false) {
  installed("vkeycode", dir, path.join(__dirname, "check.cjs"), manager);
  if (installOnly) return;
  const toolkit = createRequire(
    path.resolve(__dirname, "../testing-library-conformance/package.json"),
  );
  const result = toolkit("esbuild").buildSync({
    absWorkingDir: dir,
    bundle: true,
    write: false,
    platform: "browser",
    metafile: true,
    stdin: {
      resolveDir: dir,
      contents: `
      import keycode from "vkeycode";
      let closed = 0;
      const dismiss = event => { if (keycode(event) === 'esc') closed++; };
      window.panel = {
        open() { document.addEventListener('keydown', dismiss); },
        close() { document.removeEventListener('keydown', dismiss); },
        count() { return closed; }
      };
    `,
    },
  });
  assert(
    Object.keys(result.metafile.inputs).some((file) =>
      file.includes("node_modules/vkeycode/"),
    ),
  );
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => p && require("node:fs").existsSync(p));
  const browser = await toolkit("playwright-core").chromium.launch({
    headless: true,
    executablePath,
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<input aria-label="Message">');
    await page.addScriptTag({ content: result.outputFiles[0].text });
    await page.focus("input");
    await page.keyboard.press("Escape");
    await page.evaluate(() => window.panel.open());
    await page.keyboard.type("message");
    await page.keyboard.press("Enter");
    const events = await page.evaluate(() => {
      const values = [];
      for (const init of [
        { key: "Escape", isComposing: true },
        { key: "Escape", keyCode: 229 },
        { key: "Escape" },
      ]) {
        document.activeElement.dispatchEvent(
          new KeyboardEvent("keydown", { ...init, bubbles: true }),
        );
        values.push(window.panel.count());
      }
      return values;
    });
    assert.deepEqual(events, [0, 0, 1]);
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => window.panel.count()), 2);
    await page.evaluate(() => window.panel.close());
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => window.panel.count()), 2);
    console.log(
      manager,
      "Chrome passed focused Escape, composition and listener cleanup",
    );
  } finally {
    await browser.close();
  }
};
