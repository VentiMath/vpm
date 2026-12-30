"use strict";
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { build } = require("./build.cjs");
const names = require("./names.cjs");
async function run(browser, line, mode) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1100, height: 1160 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  try {
    await page.setContent(
      '<!doctype html><style>body{margin:10px}main{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}button{height:83px;border:none;display:grid;place-items:center;background:#edf4fc;color:#153658;font:16px system-ui}button:nth-child(even){background:#19273b;color:white}span{font:11px system-ui}</style><main id="root"></main>',
    );
    await page.addScriptTag({ path: build(line, mode, true).outfile });
    const result = [];
    for (const size of [16, "1em", 32]) {
      const states = await page.evaluate((size) => {
        const before = Array.from(document.querySelectorAll("svg"));
        if (!window.update(size)) throw Error("missing ref");
        return before.map((svg, i) => {
          if (svg !== document.querySelectorAll("svg")[i])
            throw Error("changed node");
          const s = getComputedStyle(svg),
            b = svg.getBBox();
          return {
            attrs: [
              s.width,
              s.height,
              s.stroke,
              s.strokeWidth,
              s.fill,
              svg.getAttribute("aria-hidden"),
              svg.classList.contains("marked"),
            ],
            bounds: [b.x, b.y, b.width, b.height],
          };
        });
      }, size);
      assert.equal(states.length, names.length);
      if (line === "vpm") {
        for (const [
          i,
          {
            bounds: [x, y, w, h],
          },
        ] of states.entries()) {
          assert.ok(
            x >= 0.99 &&
              y >= 0.99 &&
              x + w <= 23.01 &&
              y + h <= 23.01 &&
              w > 0 &&
              // getBBox excludes stroke width on a horizontal line.
              (names[i] === "Minus" ? h === 0 && w >= 14 : h > 0),
            names[i] + " " + [x, y, w, h],
          );
        }
        if (size === 32 && process.env.ICON_PREVIEW)
          await page.screenshot({ path: process.env.ICON_PREVIEW });
      }
      result.push(states.map((s) => s.attrs));
    }
    assert.equal(await page.getByRole("img").count(), 0);
    await page
      .getByRole("button", { name: "ChevronLeftIcon", exact: true })
      .press("Enter");
    await page
      .getByRole("button", { name: "Star", exact: true })
      .locator("svg")
      .click();
    assert.deepEqual(await page.evaluate(() => window.end()), [2, true]);
    assert.deepEqual(errors, []);
    return result;
  } finally {
    await page.close();
  }
}
async function main() {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find((file) => fs.existsSync(file));
  assert.ok(executablePath, "Set CHROME_BIN");
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    for (const mode of ["production", "development"]) {
      const actual = await run(browser, "vpm", mode);
      for (const line of ["lucide-app", "lucide-react"])
        assert.deepEqual(actual, await run(browser, line, mode));
      console.log(
        mode,
        actual.length * names.length,
        "states per control, bounds, refs, clicks and keyboard passed",
      );
    }
  } finally {
    await browser.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
