"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  esbuild = require("esbuild");
const { chromium } = require("playwright-core");
async function run(browser, current, ours, mode) {
  const dir = path.resolve(
    __dirname,
    current ? "current/node_modules" : "node_modules",
  );
  const root = path.resolve(__dirname, "../../packages/vreact-apexcharts");
  const meta = require(path.join(dir, "react-apexcharts/package.json"));
  const bundle = esbuild.buildSync({
    entryPoints: [path.join(__dirname, "scene.mjs")],
    bundle: true,
    nodePaths: [dir],
    platform: "browser",
    format: "iife",
    write: false,
    define: {
      "process.env.NODE_ENV": JSON.stringify(mode),
      CHECK_REF: String(current || ours),
    },
    alias: {
      react: path.join(dir, "react"),
      "react-dom": path.join(dir, "react-dom"),
      "react-apexcharts": ours
        ? path.join(root, "index.mjs")
        : path.join(dir, "react-apexcharts", meta.module || meta.main),
    },
    minify: true,
  }).outputFiles[0].text;
  const page = await browser.newPage({
    viewport: { width: 840, height: 565 },
    timezoneId: "UTC",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.route("**/*", (route) => route.abort());
    await page.setContent('<main style="width:680px"></main>');
    await page.addScriptTag({ content: bundle });
    const snapshots = {};
    const settle = () =>
      page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
          ),
      );
    async function draw(kind, input = {}, update = false) {
      const prev = await page.evaluate(
        ([k, v, update]) => {
          let count = update ? window.changes : window.mounts;
          window.draw(k, v);
          return count;
        },
        [kind, input, update],
      );
      await page.waitForFunction(
        ([count, update]) =>
          (update ? window.changes : window.mounts) > count &&
          document.querySelector("svg.apexcharts-svg"),
        [prev, update],
        { timeout: 5500 },
      );
      await settle();
      const shot = await page.evaluate(() => {
        const host = document.getElementById("trend");
        const svg = host.querySelector("svg.apexcharts-svg");
        const paths = Array.from(
          svg.querySelectorAll(".apexcharts-series path"),
        ).map((n) => [
          n.getAttribute("d"),
          n.getAttribute("stroke"),
          n.getAttribute("fill")?.replace(/url\(.+\)/, "paint"),
        ]);
        return {
          width: svg.getAttribute("width"),
          height: svg.getAttribute("height"),
          canvases: host.querySelectorAll(".apexcharts-canvas").length,
          cls: host.className,
          aria: host.getAttribute("aria-label"),
          labels: Array.from(
            host.querySelectorAll(".apexcharts-legend-text"),
          ).map((n) => n.textContent.trim()),
          paths,
        };
      });
      assert.equal(shot.canvases, 1);
      assert.ok(shot.paths.length > 0, kind + " must draw data");
      assert.equal(shot.aria, "Progress");
      assert.equal(shot.cls, "w-full chart");
      if (ours || current)
        assert.equal(await page.evaluate(() => window.readRef()), true);
      return shot;
    }
    async function clear() {
      await page.evaluate(() => window.draw(null));
      await settle();
      assert.equal(await page.locator("main *").count(), 0);
      if (ours)
        assert.equal(await page.evaluate(() => window.readRef()), false);
    }
    snapshots.initial = await draw("line");
    snapshots.learner = await draw("line", { rev: 9 }, true);
    assert.notDeepEqual(snapshots.learner.paths, snapshots.initial.paths);
    snapshots.theme = await draw(
      "line",
      { rev: 9, dark: true, height: 300, reuse: true },
      true,
    );
    assert.equal(Number(snapshots.theme.height), 300);
    snapshots.resize = await draw(
      "line",
      { rev: 9, dark: true, height: 300, width: 540, reuse: true },
      true,
    );
    assert.equal(Number(snapshots.resize.width), 540);
    if (ours) {
      const mounts = await page.evaluate(() => [window.mounts, window.changes]);
      await page.evaluate(() =>
        window.draw("line", { rev: 9, dark: true, height: 300, width: 540 }),
      );
      await settle();
      assert.deepEqual(
        await page.evaluate(() => [window.mounts, window.changes]),
        mounts,
      );
    }
    await clear();
    for (const kind of ["area", "mixed", "donut", "polarArea"]) {
      snapshots[kind] = await draw(kind);
      await clear();
    }
    if (ours) {
      await draw("line", { strict: true });
      const switched = await draw("line", {
        strict: true,
        reuse: true,
        overrideType: "area",
      });
      assert.deepEqual(switched, snapshots.area);
      await clear();
      await page.evaluate(() => {
        window.draw("line");
        window.draw(null);
      });
      await settle();
      assert.equal(await page.locator("main *").count(), 0);
    }
    assert.deepEqual(errors, []);
    return snapshots;
  } catch (error) {
    console.error({
      current,
      ours,
      mode,
      errors,
      counts: await page.evaluate(() => [window.mounts, window.changes]),
    });
    throw error;
  } finally {
    await page.close();
  }
}
async function main() {
  const executablePath = [
    process.env.CHROME_BIN,
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((f) => f && fs.existsSync(f));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const mode of ["production", "development"])
      for (const current of [false, true]) {
        const control = await run(browser, current, false, mode);
        const own = await run(browser, current, true, mode);
        for (const key of Object.keys(control))
          assert.deepEqual(own[key], control[key], key);
        console.log(
          mode,
          current ? "8.10.1" : "4.5.0",
          Object.keys(own).length,
          "matching browser states and cleanup passed",
        );
      }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
