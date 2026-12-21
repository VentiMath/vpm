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
    async function open(
      line,
      mode = "production",
      mobile = false,
      freeze = true,
    ) {
      const page = await browser.newPage({
        offline: true,
        timezoneId: "America/Los_Angeles",
        viewport: mobile
          ? { width: 375, height: 690 }
          : { width: 1050, height: 720 },
      });
      page.setDefaultTimeout(10000);
      page.errors = [];
      page.on("pageerror", (e) => page.errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") page.errors.push(m.text());
      });
      if (freeze)
        await page.clock.setFixedTime(new Date("2028-02-14T21:12:45.345Z"));
      await page.setContent(
        '<!doctype html><html lang="en"><head><style>body{margin:64px 20px;font:16px sans-serif}.hidden{display:none!important}*,*::before,*::after{box-sizing:border-box}</style></head><body><main id="root"></main></body></html>',
      );
      await page.addScriptTag({ path: build(line, true, mode) });
      return page;
    }
    await check(open);
  } finally {
    await browser.close();
  }
};
