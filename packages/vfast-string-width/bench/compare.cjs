"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/cli-width-conformance/";
const upstream = "fast-string-width",
  vpm = "vfast-string-width";
function batch(name, labels, expected, options) {
  return {
    name,
    async make(line) {
      const file =
        line === upstream
          ? path.resolve(root, fixture, "node_modules", upstream)
          : root;
      const width = (await import(pathToFileURL(require.resolve(file)).href))
        .default;
      return () => {
        let total = 0;
        for (const label of labels) total += width(label, options);
        return total;
      };
    },
    validate(total) {
      assert.equal(total, expected);
    },
  };
}
const cases = [
  batch(
    "Plain component labels",
    ["Button", "Select a theme", "Install components?", "src/components/atoms"],
    59,
  ),
  batch(
    "Styled menu rows",
    [
      "\x1b[36m◆\x1b[0m  Theme",
      "\x1b[90m│\x1b[0m  ◇ Neutral",
      "╭─────────────╮",
      "\x1b[32m✔\x1b[0m Installed",
    ],
    46,
  ),
  batch(
    "Mixed scripts and emoji",
    ["選択した項目", "Café e\u0301", "👩🏿‍🔬 Research", "Build 🇯🇵 tools"],
    43,
  ),
  batch("Custom columns", ["✓\tA", "Install 🚀", "🌊\t海", "🇯🇵"], 20.5, {
    tabWidth: 2,
    emojiWidth: 1.5,
    wideWidth: 2,
  }),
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
      "../vfast-string-truncated-width/index.cjs",
      "../vget-east-asian-width/index.cjs",
      "../vget-east-asian-width/width-data.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
