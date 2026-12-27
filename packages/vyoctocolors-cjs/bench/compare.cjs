"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const {
  load,
} = require("../../../scripts/terminal-layout-conformance/callers.cjs");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/terminal-layout-conformance/prompts/";
const control = createRequire(path.resolve(root, fixture, "package.json"));
const themePath = path.resolve(
  path.dirname(control.resolve("@inquirer/core")),
  "lib/theme.js",
);
const upstream = "yoctocolors-cjs",
  vpm = "vyoctocolors-cjs";
const questions = [
  "Save worker directory?",
  'Use "public" for the service worker?',
  "Save changes?",
  "Update worker?",
];
const cases = [
  [
    "Setup question, plain output",
    false,
    (s, q) => s.message(q) + " " + s.defaultAnswer("Y/n"),
  ],
  [
    "Setup question, color",
    true,
    (s, q) => s.message(q) + " " + s.defaultAnswer("Y/n"),
  ],
  ["Completion answer", true, (s, q) => s.answer(q.length % 2 ? "Yes" : "No")],
  ["Help key with nested emphasis", true, (s, q) => s.key(q)],
  [
    "Restore nested foreground",
    true,
    (s, q) => s.error("Invalid: " + s.highlight(q) + " Please retry."),
  ],
].map(([name, enabled, render]) => ({
  name,
  make(line) {
    // Select a stable terminal profile outside timing, then run the caller's
    // real style functions against one library in each fresh process.
    const file =
      line === upstream ? control.resolve(upstream) : require.resolve(root);
    const colors = load(file, {
      "node:tty": { WriteStream: { prototype: { hasColors: () => enabled } } },
    });
    const theme = load(themePath, { [upstream]: colors }).defaultTheme;
    let i = 0;
    return () => render(theme.style, questions[i++ & 3]);
  },
  validate(text) {
    assert.ok(text.length > 0);
    assert.equal(text.includes("\x1b["), enabled);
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
      fixture + "../callers.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
