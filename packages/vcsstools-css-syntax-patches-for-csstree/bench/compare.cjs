"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vcsstools-css-syntax-patches-for-csstree",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const tree = control("css-tree");
function config(line) {
  return (line === upstream ? reference : candidate).next;
}
const cases = [
  {
    name: "Fork CSS Tree and check display",
    make(line) {
      const patch = config(line);
      return () =>
        !!tree.fork(patch).lexer.matchProperty("display", "math").matched;
    },
    validate(value) {
      assert.equal(value, true);
    },
  },
];
for (const [name, key, text, valid] of [
  ["Calendar grid", "grid-template-columns", "repeat(7,minmax(0,1fr))", true],
  ["Chip foreground", "color", "#1976d2", true],
  ["Relative color", "color", "rgb(from red r g b / 50%)", true],
  ["Invalid row", "grid-row", "span 0", false],
]) {
  cases.push({
    name,
    make(line) {
      const { lexer } = tree.fork(config(line));
      const ast = tree.parse(text, { context: "value" });
      return () => !!lexer.matchProperty(key, ast).matched;
    },
    validate(value) {
      assert.equal(value, valid);
    },
  });
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
