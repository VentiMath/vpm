"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { build } = createRequire(
  path.resolve(__dirname, "../tailwind-build-conformance/vite/package.json"),
)("vite");
const { chromium } = require("playwright-core");

// Exercise the installed ESM default, without an alias or an interop shim
// on the candidate. Both builds use the same React and ApexCharts versions.
function version(root, name) {
  const file = path.join(root, "node_modules", name, "package.json");
  return JSON.parse(fs.readFileSync(file, "utf8")).version;
}
async function check(browser, root, candidate) {
  // Resolve bare imports from the consumer without writing a test file over
  // its own sources. No package aliases or workspace resolution shortcuts.
  const entry = path
    .resolve(root, "vpm-family-chart-probe.mjs")
    .replaceAll(path.sep, "/");
  const fixture = fs.readFileSync(path.join(__dirname, "family.mjs"), "utf8");
  const { output } = await build({
    root,
    plugins: [
      {
        name: "family-chart-entry",
        enforce: "pre",
        resolveId(id) {
          if (id === entry) return entry;
        },
        load(id) {
          if (id === entry)
            return candidate
              ? fixture.replace(
                  'from "react-apexcharts"',
                  'from "vreact-apexcharts"',
                )
              : fixture;
        },
      },
    ],
    configFile: false,
    logLevel: "error",
    publicDir: false,
    build: { write: false, rolldownOptions: { input: entry } },
  });
  const files = new Map(
    output.map((chunk) => ["/" + chunk.fileName, chunk.code]),
  );
  const main = output.find((chunk) => chunk.isEntry);
  const page = await browser.newPage({
    viewport: { width: 840, height: 450 },
    timezoneId: "UTC",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    const url = "http://localhost:9000";
    await page.route("**/*", (route) => {
      const target = new URL(route.request().url());
      if (target.origin !== url) return route.abort();
      if (target.pathname === "/")
        return route.fulfill({
          contentType: "text/html",
          body:
            '<!doctype html><main></main><script type="module" src="/' +
            main.fileName +
            '"></script>',
        });
      if (!files.has(target.pathname)) return route.abort();
      return route.fulfill({
        contentType: "text/javascript",
        body: files.get(target.pathname),
      });
    });
    await page.goto(url);
    const shape = await page.evaluate(() => window.shape);
    if (candidate)
      assert.equal(
        shape,
        "function",
        "Vite must expose a callable default export",
      );
    const states = [],
      heights = [];
    for (const [variant, series] of [
      [0, 2],
      [1, 3],
      [2, 1],
      [0, 2],
    ]) {
      await page.evaluate((v) => window.draw(v), variant);
      await page.waitForFunction(
        (n) => document.querySelectorAll("path.apexcharts-line").length === n,
        series,
        { timeout: 5000 },
      );
      await page.evaluate(
        () =>
          new Promise((ok) =>
            requestAnimationFrame(() => requestAnimationFrame(() => ok())),
          ),
      );
      heights.push(
        Number(await page.locator(".apexcharts-svg").getAttribute("height")),
      );
      const state = await page.evaluate(() =>
        [...document.querySelectorAll("path.apexcharts-line")].map((el) => [
          el.getAttribute("d"),
          el.getAttribute("stroke"),
        ]),
      );
      assert(state.every(([d]) => d && !d.includes("NaN")));
      states.push(state);
    }
    await page.evaluate(() => window.closeCharts());
    assert.equal(await page.locator(".apexcharts-canvas").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      candidate
        ? "packed vreact-apexcharts"
        : "react-apexcharts " + version(root, "react-apexcharts"),
      "Vite default:",
      shape,
    );
    console.log("height sequence", heights);
    return { states, heights };
  } finally {
    await page.close();
  }
}
async function run() {
  const app = process.env.VPM_CHART_INSTALL;
  assert(app);
  const executablePath = [
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((f) => f && fs.existsSync(f));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const control =
      version(app, "apexcharts") === "4.5.0"
        ? __dirname
        : path.join(__dirname, "current");
    for (const name of ["apexcharts", "react", "react-dom"])
      assert.equal(version(control, name), version(app, name), name);
    const reference = await check(browser, control, false);
    const actual = await check(browser, path.resolve(app), true);
    assert.deepEqual(actual.heights, [320, 360, 300, 320]);
    assert.deepEqual(actual.states.slice(0, 3), reference.states.slice(0, 3));
    // The control can miss the return to the original height. The first
    // render is the oracle for restoring that exact combination.
    assert.deepEqual(actual.states[3], reference.states[0]);
    console.log("Vite chart imports and four tuple-series renders passed");
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
