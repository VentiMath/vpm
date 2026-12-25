"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/terminal-layout-conformance/prompts/";
const upstream = "@inquirer/ansi",
  vpm = "vinquirer-ansi";
const control = createRequire(path.resolve(root, fixture, "package.json"));

// Rotate through prompts of different widths and wrapped heights.
const sizes = [12, 24, 40, 45, 52, 60, 80, 120].map((width, i) => ({
  column: (54 + i) % width,
  height: Math.ceil((54 + i) / width),
  extra: i % 3,
}));
const cases = [
  ["Place the input cursor", (a, s) => a.cursorTo(s.column)],
  ["Clear a previous prompt", (a, s) => a.eraseLines(s.height)],
  [
    "Redraw control bytes",
    (a, s) =>
      a.cursorDown(s.extra) +
      a.eraseLines(s.height) +
      a.cursorUp(s.extra) +
      a.cursorTo(s.column),
  ],
  [
    "Long multiline cleanup",
    (a, s) => a.eraseLines(s.height * 20) + a.cursorShow,
  ],
].map(([name, draw]) => ({
  name,
  make(line) {
    const api = line === upstream ? control(upstream) : require(root);
    let index = 0;
    return () => draw(api, sizes[index++ & 7]);
  },
  validate(text) {
    assert.match(text, /^(?:\x1b\[\??\d*[ABGKh])+$/);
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
