"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { chromium } = require("playwright-core"),
  { scene, config } = require("./scene.cjs");
const { setTimeout: delay } = require("node:timers/promises");
const component = (label, extra = false, force = false) =>
  [
    'import {memo,useState,useRef} from "react"',
    force ? "// @refresh reset" : "",
    "function useRound(){ const [round,advance]=useState(0);return {round,advance} }",
    "export const Score=memo(function Score(){",
    "const {round,advance}=useRound();",
    extra ? "const extra=useRef(1);" : "",
    "return <button css={{ color: 'rgb(35, 60, 122)' }} onClick={()=>advance(round+1)}>" +
      label +
      " {round}</button>})",
  ].join("\n");

async function run(browser, replacement) {
  return scene(replacement, async ({ root, plugins }) => {
    const vite = await import("vite");
    const file = path.join(root, "Score.tsx");
    fs.writeFileSync(file, component("First"));
    fs.writeFileSync(
      path.join(root, "index.html"),
      '<link rel="icon" href="data:,"><main></main><script type="module" src="/app.tsx"></script>',
    );
    fs.writeFileSync(
      path.join(root, "app.tsx"),
      'import {createRoot} from "react-dom/client";import {Score} from "./Score";createRoot(document.querySelector("main")).render(<Score/>);',
    );
    const server = await vite.createServer(config(root, plugins));
    let page;
    try {
      await server.listen();
      const ssr = await server.environments.ssr.transformRequest("/Score.tsx");
      a.match(ssr.code, /vemotion-react\/jsx-dev-runtime/);
      a.doesNotMatch(
        ssr.code,
        /\$Refresh(Reg|Sig)\$|@react-refresh|import\.meta\.hot/,
      );
      page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text().slice(0, 230));
      });
      const url = server.resolvedUrls.local[0];
      await page.goto(url);
      const button = page.locator("button");
      const rows = [];
      const check = async (text) => {
        await page.waitForFunction(
          (expected) =>
            document.querySelector("button")?.textContent === expected,
          text,
          { timeout: 8000 },
        );
        const row = await page.evaluate(() => [
          document.querySelector("button").textContent,
          window.saved === document.querySelector("button"),
          window.boot,
        ]);
        rows.push(row);
      };
      // On Linux Vite's watcher coalesces saves to the same file for 50 ms.
      // The browser can paint the previous edit within that window. Separate
      // the writes while keeping every observed HMR result mandatory.
      const save = async (source) => {
        await delay(100);
        fs.writeFileSync(file, source);
      };
      try {
        await button.waitFor({ timeout: 8000 });
        a.equal(
          await button.evaluate((el) => getComputedStyle(el).color),
          "rgb(35, 60, 122)",
        );
        await page.evaluate(() => {
          window.boot = 1;
          window.saved = document.querySelector("button");
        });
        await button.click();
        await check("First 1");
        await save(component("Edited"));
        await check("Edited 1");
        await save(component("Hooks", true));
        await check("Hooks 0");
        await page.evaluate(() => {
          window.saved = document.querySelector("button");
        });
        await button.click();
        await check("Hooks 1");
        await save(component("Reset", true, true));
        await check(replacement ? "Reset 0" : "Reset 1");
      } catch (e) {
        console.error(
          replacement ? "vvitejs-plugin-react" : "@vitejs/plugin-react",
          errors,
          rows,
          (await page.locator("body").innerText()).slice(0, 230),
        );
        throw e;
      }
      a.deepEqual(errors, []);
      return rows;
    } finally {
      await page?.close();
      await server.close();
    }
  });
}
async function main() {
  const executablePath = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((f) => f && fs.existsSync(f));
  if (!executablePath) throw Error("Set CHROME_BIN");
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const expected = await run(browser, false),
      actual = await run(browser, true);
    a.deepEqual(actual.slice(0, 4), expected.slice(0, 4));
    a.deepEqual(expected[4], ["Reset 1", true, 1]);
    a.deepEqual(
      actual.map((row) => row[1]),
      [true, true, false, true, false],
    );
    a.ok(actual.every((row) => row[2] === 1));
    console.log("Chrome and Vite hot edits on React 19.3.1", actual);
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
