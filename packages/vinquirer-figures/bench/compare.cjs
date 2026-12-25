"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "..");
const upstream = "@inquirer/figures",
  vpm = "vinquirer-figures";
const fixture = "../../scripts/terminal-layout-conformance/prompts/";
const control = createRequire(path.resolve(root, fixture, "package.json"));
const lib = path.join(path.dirname(control.resolve("@inquirer/core")), "lib");
const filename = (line) =>
  line === upstream ? control.resolve(upstream) : path.join(root, "index.cjs");

// Isolate module initialization from disk, parsing, and any module cache.
// The caller reads tick while initializing its theme, once per module load.
function prepare(file) {
  return vm.runInThisContext(
    "(function(require,module,exports){\n" +
      fs.readFileSync(file, "utf8") +
      "\n})",
    { filename: file },
  );
}
function instantiate(run, resolve) {
  const m = { exports: {} };
  run(resolve, m, m.exports);
  return m.exports;
}
const cases = [
  {
    name: "Initialize prompt symbols",
    make(line) {
      const file = filename(line),
        run = prepare(file),
        resolve = createRequire(file);
      return () => instantiate(run, resolve).default.tick;
    },
    validate(tick) {
      assert.match(tick, /^[✔√]$/u);
    },
  },
  {
    name: "Initialize symbols and Inquirer theme",
    make(line) {
      const file = filename(line),
        run = prepare(file),
        resolve = createRequire(file);
      const theme = path.join(lib, "theme.js"),
        initTheme = prepare(theme);
      const colors = createRequire(theme)("yoctocolors-cjs");
      function get(id) {
        if (id === upstream) return instantiate(run, resolve);
        if (id === "yoctocolors-cjs") return colors;
        throw new Error(id);
      }
      return () => instantiate(initTheme, get).defaultTheme.prefix.done;
    },
    validate(prefix) {
      assert.match(prefix, /[✔√]/u);
    },
  },
  {
    name: "Format Inquirer separator",
    make(line) {
      const api = require(filename(line)),
        entry = path.join(lib, "Separator.js"),
        resolve = createRequire(entry);
      const { Separator } = instantiate(prepare(entry), (id) =>
        id === upstream ? api : resolve(id),
      );
      return () => new Separator().separator;
    },
    validate(text) {
      assert.ok(text.includes("─".repeat(14)));
    },
  },
  {
    name: "Optional fallback conversion",
    make(line) {
      const { replaceSymbols } = require(filename(line)),
        opts = { useFallback: true };
      const inputs = ["✔ Yes", "✔ No", "✔ Saved", "✔ Done"];
      let index = 0;
      return () => replaceSymbols(inputs[index++ & 3], opts);
    },
    validate(text) {
      assert.match(text, /^√ (Yes|No|Saved|Done)$/u);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
