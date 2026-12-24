"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/cli-width-conformance/";
const upstream = "fast-wrap-ansi",
  vpm = "vfast-wrap-ansi";
function scene(name, label, columns, expected) {
  return {
    name,
    async make(line) {
      const file =
        line === upstream
          ? path.resolve(root, fixture, "node_modules", upstream)
          : root;
      const { wrapAnsi } = await import(
        pathToFileURL(require.resolve(file)).href
      );
      const settings = { hard: true, trim: false };
      return () => wrapAnsi(label, columns, settings);
    },
    validate(text) {
      assert.equal(text, expected);
    },
  };
}
const link = "\x1b]8;;https://example.org/components\x07",
  end = "\x1b]8;;\x07";
const cases = [
  scene("One-line selection", "  ◇  Select a theme", 42, "  ◇  Select a theme"),
  scene(
    "Narrow setup note",
    "Install these components in the project now?",
    21,
    "Install these \ncomponents in the \nproject now?",
  ),
  scene(
    "Color spanning rows",
    "\x1b[36mChoose a theme for this project\x1b[39m",
    18,
    "\x1b[36mChoose a theme for\x1b[39m\n\x1b[36m this project\x1b[39m",
  ),
  scene(
    "Component path",
    "src/components/inputs/Select/index.tsx",
    16,
    "src/components/i\nnputs/Select/ind\nex.tsx",
  ),
  scene(
    "Linked menu item",
    link + "Read the documentation" + end,
    14,
    link + "Read the " + end + "\n" + link + "documentation" + end,
  ),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "terminal.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vfast-string-width/index.cjs",
      "../vfast-string-truncated-width/index.cjs",
      "../vget-east-asian-width/index.cjs",
      "../vget-east-asian-width/width-data.cjs",
      "../vstrip-ansi/index.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
