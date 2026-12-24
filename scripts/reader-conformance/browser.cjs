"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { buildSync } = require("esbuild");
function bundle(entry) {
  return buildSync({
    stdin: { contents: entry, resolveDir: __dirname },
    write: false,
    bundle: true,
    platform: "browser",
    minify: true,
  }).outputFiles[0].text;
}
async function exercise(browser, entry, cases) {
  const page = await browser.newPage();
  try {
    await page.evaluate(() => {
      window.Prism = { manual: true };
    });
    await page.addScriptTag({ content: bundle(entry) });
    return await page.evaluate((cases) => {
      const results = [];
      for (const [language, text, tag = "code"] of cases) {
        const frame = document.createElement("iframe");
        document.body.append(frame);
        const doc = frame.contentDocument;
        const outer = doc.createElement("div");
        outer.className = "example language-" + language;
        const el = doc.createElement(tag);
        el.className = "padded";
        if (tag === "code") {
          const parent = doc.createElement("pre");
          parent.tabIndex = -1;
          parent.append(el);
          outer.append(parent);
        } else outer.append(el);
        doc.body.append(outer);
        el.textContent = text;
        let invoked = 0;
        function done() {
          if (this === el) invoked++;
        }
        const state = () => [
          el.textContent === text,
          el.className,
          el.parentElement.className,
          el.parentElement.getAttribute("tabindex"),
          el.innerHTML,
          el.querySelectorAll(":not(span)").length,
          invoked,
        ];
        window.subject.highlightElement(el, false, done);
        if (
          el.textContent !== text ||
          el.querySelector(":not(span)") ||
          invoked !== 1
        )
          throw Error("Text or element contract changed");
        results.push(state());
        if (
          !Array.from(el.querySelectorAll("span")).every(
            (s) => s.ownerDocument === doc,
          )
        )
          throw Error("Wrong owner");
        el.textContent = "false";
        window.subject.highlightElement(el, false, done);
        if (el.textContent !== "false" || invoked !== 2)
          throw Error("Update lost source or callback");
        results.push(state());
        frame.remove();
      }
      return results;
    }, cases);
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
    const cases = [
      [
        "json",
        JSON.stringify({ theme: "night", sample: "<em>" }, null, 2),
        "pre",
      ],
      ["js", "const name = 'Staff';", "pre"],
      ["tsx", "const body = <Tag title={text}/>;"],
      ["bash", "npm run build"],
      ["unknown", "<img> & </code>"],
      ["html", "<a>hello</a>"],
      ["css", "html { font-size: 62.5%; }"],
    ];
    const candidate =
      'import * as p from "../../packages/vprismjs/index.mjs"; window.subject=p';
    const control = 'window.subject=require("./controls.cjs")';
    const baseline = await exercise(browser, control, cases);
    const actual = await exercise(browser, candidate, cases);
    assert.deepEqual(actual, baseline);
    if (process.argv[2]) {
      const { samples } = require("./samples.cjs")(...process.argv.slice(2));
      const results = await exercise(browser, candidate, samples);
      assert.equal(results.length, 2 * samples.length);
      console.log(samples.length, "checkout examples preserved in Chrome");
    }
    console.log(
      cases.length,
      "inherited-language, iframe and update comparisons",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
