"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const formatter = process.argv.includes("--format");
const { build, verify } = formatter
  ? require("./format-check.cjs")
  : require("./aria-check.cjs");
(async () => {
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
    const rows = [];
    for (const vpm of [false, true]) {
      const page = await browser.newPage({ offline: true });
      await page.setContent("<!doctype html><html><body></body></html>");
      const bundle = await page.addScriptTag({ content: build(vpm) });
      await bundle.evaluate((node) => node.remove());
      rows.push(await page.evaluate(() => window.observe(document)));
      await page.close();
    }
    verify(...rows);
    console.log(
      formatter
        ? "Chrome: Testing Library diagnostics agree."
        : "Chrome: unchanged DOM and Jest DOM queries, live role changes and unsupported filters agree.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
