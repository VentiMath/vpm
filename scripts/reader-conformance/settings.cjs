"use strict";
// Opt-in check against two caller checkouts. Never copy application code or
// settings into the repository. The browser gets only synthetic data.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildSync } = require("esbuild");
const { chromium } = require("playwright-core");

function bundle(dir, name, mode) {
  const result = buildSync({
    stdin: {
      resolveDir: path.resolve(dir),
      loader: "tsx",
      contents: `
        import { StrictMode } from "react";
        import { createRoot } from "react-dom/client";
        import { createTheme, ThemeProvider } from "vmui-material/styles";
        import Example from "./src/@fuse/core/FuseHighlight";
        const theme = createTheme({cssVariables: true});
        const root = createRoot(document.querySelector("main"));
        window.show = text => root.render(
          <StrictMode><ThemeProvider theme={theme}>
            <Example component="pre" className="language-json">{text}</Example>
          </ThemeProvider></StrictMode>);
        window.closeExample = () => root.unmount();
      `,
    },
    metafile: true,
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    bundle: true,
    write: false,
    jsx: "automatic",
    platform: "browser",
  });
  const inputs = Object.keys(result.metafile.inputs);
  assert(
    inputs.some((p) => p.includes("node_modules/" + name + "/")),
    name,
  );
  if (name === "vprismjs")
    assert(!inputs.some((p) => p.includes("node_modules/prismjs/")));
  return result.outputFiles[0].text;
}

async function run(browser, dir, name, mode) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  try {
    await page.route("**/*", (route) => route.abort());
    await page.setContent("<main></main>");
    await page.evaluate(() => {
      window.copied = [];
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async writeText(text) {
            window.copied.push(text);
          },
        },
      });
    });
    await page.addScriptTag({ content: bundle(dir, name, mode) });
    const states = [];
    for (const [index, layout] of ["wide", "narrow", "wide"].entries()) {
      const text = JSON.stringify(
        {
          layout,
          label: "π & <em>例</em>",
          enabled: index !== 1,
          size: 1.5 + index,
        },
        null,
        2,
      );
      await page.evaluate((t) => window.show(t), text);
      await page.waitForFunction(
        (t) => {
          const el = document.querySelector("pre.language-json");
          return el?.textContent === t && el.querySelector(".token.property");
        },
        text,
        { timeout: 5000 },
      );
      const pre = page.locator("pre");
      assert.equal(await pre.locator("em").count(), 0);
      states.push(await pre.innerHTML());
      await page
        .getByRole("button")
        .filter({ hasText: "Copy" })
        .click({ timeout: 3000 });
      assert.equal(await page.evaluate(() => window.copied.at(-1)), text);
    }
    await page.evaluate(() => window.closeExample());
    assert.equal(await page.locator("pre").count(), 0);
    assert.deepEqual(errors, []);
    return states;
  } catch (error) {
    if (errors.length) console.error(errors);
    throw error;
  } finally {
    await page.close();
  }
}

async function main() {
  const [, , control, candidate] = process.argv;
  assert(
    control && candidate,
    "Expected control and candidate site directories",
  );
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => p && fs.existsSync(p));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const mode of ["development", "production"]) {
      const before = await run(browser, control, "prismjs", mode);
      const after = await run(browser, candidate, "vprismjs", mode);
      assert.deepEqual(after, before);
      console.log(
        mode,
        "three settings updates, literal markup, copy and unmount matched",
      );
    }
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
