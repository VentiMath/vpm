"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { buildSync } = require("esbuild");
// Only the candidate resolves from the installation. Keep reference
// dependencies isolated in the control fixture.
const installation = process.env.VPM_LEAF_INSTALL || undefined;
const prismEntry = installation
  ? "vprismjs"
  : "../../packages/vprismjs/index.mjs";
const themeEntry = installation
  ? "vprismjs/themes"
  : "../../packages/vprismjs/themes.mjs";
function bundle(entry, resolveDir = __dirname) {
  return buildSync({
    stdin: { contents: entry, resolveDir },
    write: false,
    bundle: true,
    platform: "browser",
    minify: true,
  }).outputFiles[0].text;
}
async function exercise(browser, entry, cases, root) {
  const page = await browser.newPage();
  try {
    await page.evaluate(() => {
      window.Prism = { manual: true };
    });
    await page.addScriptTag({ content: bundle(entry, root) });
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
async function verifyThemes(browser, css) {
  const page = await browser.newPage();
  try {
    await page.addStyleTag({ content: css });
    await page.addScriptTag({
      content: bundle(
        `import * as prism from "${prismEntry}"; import * as themes from "${themeEntry}"; window.reader={prism,themes}`,
        installation,
      ),
    });
    const result = await page.evaluate(() => {
      const { prism, themes } = window.reader;
      const host = document.createElement("pre");
      host.className = "language-js";
      const code = document.createElement("code");
      code.textContent = "const count = 12";
      host.append(code);
      document.body.append(host);
      prism.highlightElement(code);
      const token = code.querySelector(".keyword");
      const literal = code.querySelector(".number");
      const style = document.createElement("style");
      document.head.append(style);
      return [themes.lightTheme, themes.darkTheme].map((text) => {
        style.textContent = text;
        return [
          getComputedStyle(code).backgroundColor,
          getComputedStyle(token).color,
          getComputedStyle(literal).color,
          code.textContent,
        ];
      });
    });
    assert.deepEqual(result, [
      [
        "rgb(251, 252, 255)",
        "rgb(134, 55, 148)",
        "rgb(156, 61, 21)",
        "const count = 12",
      ],
      [
        "rgb(21, 29, 43)",
        "rgb(226, 171, 255)",
        "rgb(255, 188, 135)",
        "const count = 12",
      ],
    ]);
    console.log(
      "Both reader themes applied to registered tokens without changing the text",
    );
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
    const candidate = `import * as p from "${prismEntry}"; window.subject=p`;
    const control = 'window.subject=require("./controls.cjs")';
    const baseline = await exercise(browser, control, cases);
    const actual = await exercise(browser, candidate, cases, installation);
    assert.deepEqual(actual, baseline);
    let css =
      'code[class*="language-"] {background:#222} .token.number {color: white}';
    if (process.argv[2]) {
      const { samples } = require("./samples.cjs")(...process.argv.slice(2));
      css = require("node:child_process").execFileSync(
        "git",
        ["show", process.argv[3] + ":public/assets/styles/prism.css"],
        { cwd: process.argv[2], encoding: "utf8" },
      );
      const results = await exercise(browser, candidate, samples, installation);
      assert.equal(results.length, 2 * samples.length);
      console.log(samples.length, "checkout examples preserved in Chrome");
    }
    await verifyThemes(browser, css);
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
