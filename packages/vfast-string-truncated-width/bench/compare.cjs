"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  { pathToFileURL } = require("node:url"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/cli-width-conformance/";
const upstream = "fast-string-truncated-width",
  vpm = "vfast-string-truncated-width";
const baseline = path.resolve(root, fixture, "node_modules", upstream);
const noCut = { limit: Infinity, ellipsis: "", ellipsisWidth: 0 };
function workload(expected, name, strings, opts = noCut) {
  return {
    name,
    async make(line) {
      const load = async (file) =>
        (await import(pathToFileURL(require.resolve(file)).href)).default;
      const measure = await load(line === upstream ? baseline : root);
      const options = {};
      return () => {
        let total = 0;
        for (const label of strings) {
          const n = measure(label, opts, options);
          total += n.width + n.index;
        }
        return total;
      };
    },
    validate(value) {
      a.equal(value, expected);
    },
  };
}
const cases = [
  workload(118, "Plain component labels", [
    "Button",
    "Select a theme",
    "Install components?",
    "src/components/atoms",
  ]),
  workload(133, "Styled prompt lines", [
    "\x1b[36m◆\x1b[0m  Pick a theme",
    "\x1b[90m│\x1b[0m  ◇ Neutral",
    "╭─────────────╮",
    "\x1b[32m✔\x1b[0m Installed",
  ]),
  workload(88, "Mixed scripts and emoji", [
    "選択した項目",
    "Café e\u0301",
    "👩🏿‍🔬 Research",
    "Build 🇯🇵 tools",
  ]),
  workload(
    88,
    "Prefix with ellipsis",
    [
      "components/ui/buttons",
      "select one or more",
      "theme-neutral.ts",
      "Choose a template",
    ],
    { limit: 12, ellipsis: "…" },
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
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vget-east-asian-width/index.cjs",
      "../vget-east-asian-width/width-data.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
