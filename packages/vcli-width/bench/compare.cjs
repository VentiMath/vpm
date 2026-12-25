"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/terminal-layout-conformance/prompts/",
  upstream = "cli-width",
  vpm = "vcli-width";
// Rotate through actual widths so constant folding cannot eliminate the
// getter. Both sides see the same resize sequence and fresh prompt options.
const widths = Uint16Array.of(52, 80, 100, 64, 40, 96, 120, 132);
const cases = [
  ["Prompt redraw after resize", (n) => ({ columns: n })],
  [
    "Terminal size method",
    (n) => ({
      getWindowSize() {
        return [n, 32];
      },
    }),
  ],
  ["Redirected output, default width", () => ({}), 80],
  ["Configured width for a pipe", () => ({}), 132, "132"],
].map(([name, create, expected, env]) => ({
  name,
  make(line) {
    const read =
      line === upstream
        ? require(path.resolve(root, fixture, "node_modules", upstream))
        : require(root);
    if (env) process.env.CLI_WIDTH = env;
    else delete process.env.CLI_WIDTH;
    const outputs = Array.from(widths, create);
    for (const [i, output] of outputs.entries())
      assert.equal(read({ output, defaultWidth: 80 }), expected ?? widths[i]);
    let index = 0;
    return () => read({ output: outputs[index++ & 7], defaultWidth: 80 });
  },
  validate(value) {
    if (expected) assert.equal(value, expected);
    else assert.ok(widths.includes(value));
  },
}));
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
