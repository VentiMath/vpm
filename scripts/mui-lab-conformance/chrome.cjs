"use strict";
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const { build } = require("./build.cjs");
module.exports = async function run(check) {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find((file) => fs.existsSync(file));
  if (!executablePath) throw Error("Set CHROME_BIN");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const pageFor = async (line, mode = "production", html = "") => {
      const page = await browser.newPage({
        viewport: { width: 1100, height: 900 },
        offline: true,
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await page.setContent(
        '<!doctype html><html><head><style>html{font-size:16px}body{margin:0;padding:16px}*,*::before,*::after{box-sizing:border-box}article{background:#eee}</style></head><body><main id="root">' +
          html +
          "</main></body></html>",
      );
      await page.addScriptTag({ path: build(line, true, mode) });
      if (errors.length) throw Error(errors.join("; "));
      page.labErrors = errors;
      return page;
    };
    await check(pageFor);
  } finally {
    await browser.close();
  }
};
