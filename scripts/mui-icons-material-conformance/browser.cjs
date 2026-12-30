"use strict";
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const {
  chromium,
} = require("../mui-lab-conformance/node_modules/playwright-core");
const { build } = require("./build.cjs");
const names = require("./names.cjs");
async function scene(browser, line, mode) {
  const page = await browser.newPage({
    viewport: { width: 880, height: 620 },
    offline: true,
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.setContent(
    '<!doctype html><style>body{margin:10px}main{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}button{height:80px;border:0;background:#eff4fb;color:#193659;display:grid;place-items:center}button:nth-child(even){background:#19273b;color:white}</style><main id="root"></main>',
  );
  await page.addScriptTag({ path: build(line, true, mode) });
  assert.ok(await page.evaluate(() => window.mounted));
  assert.equal(
    await page.getByRole("img").count(),
    Math.floor(names.length / 2),
  );
  const sizes = [];
  for (const large of [false, true]) {
    const result = await page.evaluate((large) => {
      const before = Array.from(document.querySelectorAll("svg"));
      if (!window.update(large)) throw Error("missing svg ref");
      return Array.from(document.querySelectorAll("svg"), (svg, i) => {
        if (before[i] !== svg) throw Error("changed DOM identity");
        const style = getComputedStyle(svg);
        const b = svg.getBBox();
        const bounds = [b.x, b.y, b.width, b.height];
        const attrs = [
          svg.dataset.icon,
          svg.dataset.testid || null,
          svg.getAttribute("role"),
          svg.getAttribute("aria-hidden"),
          svg.querySelector("title")?.textContent || null,
          style.width,
          style.height,
          style.fill,
          style.marginRight,
        ];
        return { attrs, bounds };
      });
    }, large);
    assert.deepEqual(
      result.map((r) => r.attrs[0]),
      names,
    );
    if (line === "vpm") {
      for (const {
        attrs: [name],
        bounds: [x, y, w, h],
      } of result) {
        assert.ok(
          w >= 8 &&
            h >= 8 &&
            x >= 0 &&
            y >= 0 &&
            x + w <= 24.01 &&
            y + h <= 24.01,
          name + " " + [x, y, w, h],
        );
      }
      if (large && process.env.ICON_PREVIEW)
        await page.screenshot({ path: process.env.ICON_PREVIEW });
    }
    sizes.push(result.map((r) => r.attrs));
  }
  await page.locator("svg[data-icon=ChevronLeft]").click();
  await page.getByRole("button", { name: "ChevronRight", exact: true }).focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => window.countClicks()), 2);
  assert.ok(await page.evaluate(() => window.detach()));
  assert.deepEqual(errors, []);
  await page.close();
  return sizes;
}
async function main() {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find((f) => fs.existsSync(f));
  assert.ok(executablePath, "Set CHROME_BIN");
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const modeOverride = process.env.VPM_REACT_MODE;
    for (const mode of modeOverride
      ? [modeOverride]
      : ["production", "development"]) {
      const app = await scene(browser, "app", mode);
      for (const line of ["current", "vpm"])
        assert.deepEqual(await scene(browser, line, mode), app);
      console.log(
        mode,
        "Chrome matched",
        names.length * app.length,
        "icon states, refs, click and keyboard handling",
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
