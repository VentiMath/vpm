"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const {
  command,
  fixture,
} = require("../../../scripts/terminal-layout-conformance/command.cjs");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/terminal-layout-conformance/";
const upstream = "cliui",
  vpm = "vcliui";
function help(name, args, width) {
  return {
    name,
    make(line) {
      const create = line === upstream ? fixture(upstream) : require(root);
      const operations = [];
      let options;
      // Record the actual calls from MSW once, before timing. Replay with
      // fresh column objects because cliui writes their computed widths.
      command({
        cliui: (opts) => {
          options = opts;
          return {
            div(...cols) {
              operations.push(["div", cols]);
            },
            span(...cols) {
              operations.push(["span", cols]);
            },
            toString() {
              return "";
            },
          };
        },
      })(args, width);
      assert.ok(operations.length > 5);
      return () => {
        const display = create(options);
        for (const [method, cols] of operations) {
          display[method](
            ...cols.map((c) => (typeof c === "string" ? c : { ...c })),
          );
        }
        return display.toString();
      };
    },
    validate(text) {
      assert.ok(text.includes("Options:"));
      assert.equal(text.trimEnd(), command({})(args, width).output.trimEnd());
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      help("MSW top-level help at 80 columns", ["--help"], 80),
      help("Worker setup help at 80 columns", ["init", "--help"], 80),
      help("Worker setup help at 24 columns", ["init", "--help"], 24),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "command.cjs",
      dir + "callers.cjs",
      dir + "prepare-command.cjs",
      dir + "args/package-lock.json",
      "../vstring-width/index.cjs",
      "../vstrip-ansi/index.cjs",
      "../vwrap-ansi/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
