"use strict";
const { chromium } = require("playwright-core");
const { buildSync } = require("esbuild");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

function bundle(dir, name) {
  const output = buildSync({
    stdin: {
      resolveDir: dir,
      contents:
        "import { v4 as uuidv4 } from " +
        JSON.stringify(name) +
        "; window.createRow = row => ({...row, id: row.id || uuidv4()});",
    },
    platform: "browser",
    format: "iife",
    bundle: true,
    write: false,
    metafile: true,
  });
  if (name === "vuuid/v4") {
    const inputs = Object.keys(output.metafile.inputs)
      .filter((file) => file !== "<stdin>")
      .map((file) => fs.realpathSync(file).replaceAll("\\", "/"));
    const entry = fs.realpathSync(path.join(dir, "node_modules/vuuid/lib/v4.js"));
    assert(inputs.includes(entry.replaceAll("\\", "/")));
    assert(
      !inputs.some(
        (file) =>
          file.endsWith("/vuuid/index.js") || file.endsWith("/lib/v1.js"),
      ),
    );
  }
  return output.outputFiles[0].text;
}

module.exports = async function checkBrowser(consumers) {
  const executablePath =
    process.env.CHROME_BIN ||
    [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ].find((file) => fs.existsSync(file));
  if (!executablePath) throw Error("Set CHROME_BIN");
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const [dir, name] of [
      [__dirname, "uuid"],
      ...consumers.map((dir) => [dir, "vuuid/v4"]),
    ]) {
      const code = bundle(dir, name);
      for (const fallback of [false, true]) {
        const page = await browser.newPage();
        try {
          await page.route("**/*", (route) =>
            route.fulfill({
              status: 200,
              contentType: "text/html",
              body: "<!doctype html>",
            }),
          );
          await page.goto("https://mock.invalid");
          if (fallback)
            await page.evaluate(
              () =>
                Object.defineProperty(crypto, "randomUUID", {
                  value: undefined,
                  configurable: true,
                }) && true,
            );
          else
            assert.equal(
              await page.evaluate(() => typeof crypto.randomUUID),
              "function",
            );
          await page.addScriptTag({ content: code });
          const result = await page.evaluate(() => {
            const ids = new Set();
            const source = Object.freeze({ title: "Note" });
            const format =
              /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
            for (let i = 0; i < 512; i++) {
              const created = window.createRow(
                i % 2 ? source : { ...source, id: "" },
              );
              if (!format.test(created.id) || created.title !== source.title)
                throw Error("Bad mock row");
              ids.add(created.id);
            }
            // The same table receives existing and newly created records.
            // Reusing an ID must preserve the record on the next edit.
            const existing = Object.freeze({ id: "clé-☀", title: "Known" });
            const table = new Map();
            for (const input of [existing, source, { id: "" }, existing]) {
              const item = window.createRow(input);
              table.set(item.id, item);
            }
            if (table.size !== 3 || table.get(existing.id)?.title !== "Known")
              throw Error("Mixed new and existing IDs no longer identify the same rows");
            return [
              ids.size,
              "id" in source,
              window.createRow({ id: "clé-☀" }).id,
            ];
          });
          assert.deepEqual(result, [512, false, "clé-☀"]);
        } finally {
          await page.close();
        }
      }
      if (name === "vuuid/v4") {
        const page = await browser.newPage();
        try {
          await page.evaluate(() => {
            Object.defineProperty(globalThis, "crypto", { value: undefined });
          });
          await page.addScriptTag({ content: code });
          const stored = await page.evaluate(() =>
            window.createRow({ id: "saved-key", title: "Stored" }),
          );
          assert.deepEqual(stored, { id: "saved-key", title: "Stored" });
          await assert.rejects(
            page.evaluate(() => window.createRow({})),
            /Web Crypto/,
          );
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  console.log(
    "Chrome: UUID 11 and each packed install preserve supplied keys and create 512 distinct v4 IDs on each Web Crypto path. Missing randomness rejects.",
  );
};
