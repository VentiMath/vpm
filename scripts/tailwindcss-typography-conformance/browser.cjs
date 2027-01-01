"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const build = require("./contract.cjs");

const article = `<h1>Math <strong>guide</strong></h1>
  <p class="lead">A sample introduction with a <a href="#steps">link</a>.</p>
  <p>Try <strong>round one</strong>. Press <kbd>Esc</kbd>, or use <code>solve(x)</code>.
  <a href="#next"><strong>Read on</strong> <code>next</code></a></p>
  <hr>
  <h2 id="steps">Two <code>steps</code></h2>
  <ol type="A"><li><p>First</p><p>Last</p></li><li>Another</li></ol>
  <ul><li><p>Start</p><p>Middle</p><p>End</p><ul><li>Nested</li></ul></li></ul>
  <dl><dt>Term</dt><dd>Meaning</dd></dl>
  <blockquote><p>Quote <strong>one</strong>.</p><p>And two.</p></blockquote>
  <h3>Code <code>example</code></h3>
  <pre><code>let total = 3 + 5;</code></pre>
  <div class="not-prose"><p>A widget</p><button><code>Go</code></button></div>
  <p class="not-prose">Excluded paragraph</p>
  <h4><strong>Scores</strong></h4>
  <table><thead><tr><th>Team</th><th>Score</th></tr></thead>
    <tbody><tr><td>A</td><td>8</td></tr><tr><td>B</td><td>9</td></tr></tbody>
    <tfoot><tr><td>Total</td><td>17</td></tr></tfoot></table>
  <figure><picture><img alt="" width="12" height="8" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'/%3E"></picture><figcaption>Figure 1.</figcaption></figure>
  <p>Last paragraph.</p>`;

async function view(page, css, { dark, dir, mode }) {
  const content =
    mode === "guide"
      ? "<span>" + article + "</span>"
      : mode === "nested"
        ? '<section class="prose prose-sm dark:prose-invert">' +
          article +
          "</section>"
        : article;
  const extra =
    mode === "guide"
      ? "max-w-none"
      : mode === "compact"
        ? "prose-sm"
        : mode === "wide"
          ? "flex flex-col max-w-6xl"
          : "";
  await page.setContent(`<!doctype html><html class="${dark ? "dark" : ""}" dir="${dir}">
    <style>${css}</style><style>body{background:${dark ? "#202024" : "#fff"}}main{padding:12px}</style>
    <main><div class="prose dark:prose-invert ${extra}">${content}</div></main></html>`);
  return page.evaluate(() => {
    const props =
      "display color backgroundColor fontFamily fontSize lineHeight fontStyle fontWeight maxWidth marginTop marginBottom paddingTop paddingBottom paddingLeft paddingRight borderTopWidth borderBottomWidth borderLeftWidth borderRightWidth borderTopColor borderBottomColor borderLeftColor borderRightColor borderRadius boxShadow textDecorationLine listStyleType verticalAlign textAlign overflowX".split(
        " ",
      );
    const rows = [];
    for (const [i, element] of [
      ...document.querySelectorAll(".prose, .prose *"),
    ].entries()) {
      const computed = getComputedStyle(element);
      const row = { tag: element.localName + i };
      for (const prop of props) row[prop] = computed[prop];
      const bounds = element.getBoundingClientRect();
      row.rect = [bounds.x, bounds.y, bounds.width, bounds.height];
      if (element.matches("code,blockquote p,li")) {
        for (const suffix of element.matches("li")
          ? ["::marker"]
          : ["::before", "::after"]) {
          const pseudo = getComputedStyle(element, suffix);
          row[suffix] = [pseudo.content, pseudo.color, pseudo.fontWeight];
        }
      }
      rows.push(row);
    }
    return rows;
  });
}

async function check(sheets, app = false) {
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((f) => f && fs.existsSync(f));
  assert.ok(executablePath, "Set CHROME_BIN");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  let count = 0,
    seen = 0;
  const differences = new Set();
  try {
    const page = await browser.newPage({ offline: true });
    for (const mode of ["guide", "docs", "compact", "nested", "wide"]) {
      for (const dark of [false, true])
        for (const dir of ["ltr", "rtl"]) {
          const config = { mode, dark, dir };
          await page.setViewportSize({
            width: dir === "rtl" ? 390 : 920,
            height: 760,
          });
          const scenes = [];
          let expected;
          for (const [i, css] of sheets.entries()) {
            scenes.push(await view(page, css, config));
            if (i === 1) expected = await page.screenshot({ fullPage: true });
          }
          const [old, current, ours] = scenes;
          assert.equal(ours.length, current.length);
          assert.equal(old.length, current.length);
          for (const [i, row] of ours.entries()) {
            assert.deepEqual(
              row,
              current[i],
              JSON.stringify(config) + " " + row.tag,
            );
            for (const key of Object.keys(row)) {
              if (JSON.stringify(row[key]) !== JSON.stringify(old[i][key])) {
                const change = row.tag.replace(/\d+$/, "") + "." + key;
                differences.add(change);
                assert.ok(
                  ["kbd.boxShadow", "hr.borderTopWidth"].includes(change),
                  change,
                );
              }
            }
          }
          if (mode === "guide") assert.equal(ours[0].maxWidth, "none");
          else assert.notEqual(ours[0].maxWidth, "none");
          if (mode === "wide") {
            const rem = await page.evaluate(() =>
              parseFloat(getComputedStyle(document.documentElement).fontSize),
            );
            assert.equal(ours[0].maxWidth, 72 * rem + "px");
            assert.equal(ours[0].display, "flex");
          }
          if (app) assert.equal(ours[0].fontSize, "13px");
          assert.notEqual(
            ours.find((row) => row.tag.startsWith("kbd")).boxShadow,
            "none",
          );
          assert.equal(
            await page
              .locator(".not-prose code")
              .evaluate((e) => getComputedStyle(e, "::before").content),
            "none",
          );
          assert.equal(
            await page
              .locator("pre code")
              .evaluate((e) => getComputedStyle(e, "::before").content),
            "none",
          );
          assert.equal(
            await page
              .locator("p > code")
              .first()
              .evaluate((e) => getComputedStyle(e, "::before").content),
            '"`"',
          );
          assert.ok(
            expected.equals(await page.screenshot({ fullPage: true })),
            "Pixel differences from 0.5.20 in " + JSON.stringify(config),
          );
          seen += ours.length;
          count++;
        }
    }
    console.log(
      app ? "App" : "Fixture",
      count,
      "Chrome scenes,",
      seen,
      "elements matched 0.5.20. Differences from 0.5.16:",
      [...differences],
    );
  } finally {
    await browser.close();
  }
}

if (require.main === module)
  build()
    .then((s) => check(s))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
module.exports = check;
