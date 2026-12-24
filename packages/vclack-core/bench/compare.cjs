"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/cli-width-conformance/",
  upstream = "@clack/core",
  vpm = "vclack-core";
function measure(name, build, expected) {
  return {
    name,
    make(line) {
      const api = require(
        line === upstream
          ? path.resolve(root, fixture, "node_modules", upstream)
          : root,
      );
      return build(api);
    },
    validate(value) {
      assert.equal(value, expected);
    },
  };
}
const output = { columns: 40, rows: 12 },
  render = () => "",
  options = ["Default", "Light", "Dark"].map((value) => ({ value }));
const cases = [
  measure(
    "Set up template selection",
    (api) => () =>
      new api.SelectPrompt({ options, initialValue: "Dark", render }).value,
    "Dark",
  ),
  measure(
    "Validate required path",
    (api) => {
      const validate = (v) => (v?.trim() ? undefined : "Required");
      return () => api.runValidation(validate, "  ");
    },
    "Required",
  ),
  measure(
    "Wrap a terminal question",
    (api) => () =>
      api.wrapTextWithPrefix(
        output,
        "Install components in this directory? Continue?",
        "│  ",
        "◆  ",
      ),
    "◆  Install components in this directory?\n│   Continue?",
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
      "../vfast-wrap-ansi/index.cjs",
      "../vfast-string-width/index.cjs",
      "../vsisteransi/index.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
