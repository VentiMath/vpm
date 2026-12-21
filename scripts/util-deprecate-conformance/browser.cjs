"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { chromium } = require("playwright-core");

function bundle(dir, name) {
  const result = buildSync({
    stdin: {
      contents: 'import wrap from "' + name + '"; globalThis.wrap=wrap;',
      resolveDir: dir,
    },
    bundle: true,
    write: false,
    platform: "browser",
    metafile: true,
  });
  const inputs = Object.keys(result.metafile.inputs);
  assert.ok(
    inputs.some((p) =>
      p.endsWith(
        "/" + name + "/browser." + (name === "vutil-deprecate" ? "cjs" : "js"),
      ),
    ),
  );
  return result.outputFiles[0].text;
}

async function observe(browser, source, polyfill = false) {
  const page = await browser.newPage({ offline: true });
  try {
    if (polyfill)
      await page.evaluate(() => {
        window.global = window;
      });
    await page.addScriptTag({ content: source });
    return await page.evaluate(() => {
      const cases = [
        {},
        { noDeprecation: "TrUe" },
        { noDeprecation: "1" },
        { traceDeprecation: "true" },
        { throwDeprecation: "TRUE" },
        { throwDeprecation: "true", traceDeprecation: "true" },
        null,
      ];
      return cases.map((flags) => {
        const logs = [];
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          get() {
            if (flags === null)
              throw new DOMException("blocked", "SecurityError");
            return flags;
          },
        });
        console.warn = (message) => logs.push(["warn", message]);
        console.trace = (message) => logs.push(["trace", message]);
        function add(n) {
          return this.base + n;
        }
        const receiver = { base: 3, fn: window.wrap(add, "deprecated") };
        logs.push(receiver.fn === add);
        for (let i = 0; i < 4; i++) {
          if (i === 2 && flags) flags.throwDeprecation = "false";
          try {
            logs.push(receiver.fn(i));
          } catch (e) {
            logs.push([e.name, e.message]);
          }
        }
        return logs;
      });
    });
  } finally {
    await page.close();
  }
}

module.exports = async function check(dir) {
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => p && fs.existsSync(p));
  assert.ok(executablePath, "Set CHROME_BIN");
  const upstream = bundle(__dirname, "util-deprecate"),
    own = bundle(dir, "vutil-deprecate");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const actual = await observe(browser, own);
    // Match the browserify environment documented by util-deprecate.
    assert.deepEqual(actual, await observe(browser, upstream, true));
    assert.deepEqual(actual, await observe(browser, own, true));
    const bare = await observe(browser, upstream);
    assert.deepEqual(bare[1], bare[0]);
    assert.deepEqual(actual[1], [true, 3, 4, 5, 6]);
    assert.deepEqual(actual[3][1], ["trace", "deprecated"]);
    assert.deepEqual(actual[4][1], ["Error", "deprecated"]);
    assert.deepEqual(actual[4][2], ["Error", "deprecated"]);
    assert.deepEqual(actual[0], [false, ["warn", "deprecated"], 3, 4, 5, 6]);
    assert.deepEqual(actual[6], actual[0]);
    console.log(
      "Chrome matched",
      actual.length,
      "storage and reporting scenarios including blocked storage",
    );
  } finally {
    await browser.close();
  }
};
