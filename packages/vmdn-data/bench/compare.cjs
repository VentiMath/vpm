"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "css-grammar/package.json",
);
const vpm = "vmdn-data",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const host = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const fs = require("node:fs");
const sheets = {
  properties: "properties",
  syntaxes: "syntaxes",
  "at-rules": "atRules",
};
function tables(line) {
  return (line === upstream ? reference : candidate).css;
}
// The harness assigns one variant per process. Load CSS Tree after
// selecting its exact data inputs, once, outside the timing loop.
let tree;
function engine(line) {
  if (tree) return tree;
  for (const [kind, key] of Object.entries(sheets)) {
    const id = host.resolve("mdn-data/css/" + kind + ".json");
    host(id);
    require.cache[id].exports = tables(line)[key];
  }
  tree = host("css-tree");
  return tree;
}
const cases = [
  {
    name: "Decode three JSON tables",
    make(line) {
      const texts = Object.keys(sheets).map((kind) =>
        fs.readFileSync(
          line === upstream
            ? control.resolve(upstream + "/css/" + kind + ".json")
            : root + "/css/" + kind + ".json",
          "utf8",
        ),
      );
      return () => texts.map((s) => JSON.parse(s));
    },
    validate(out) {
      assert.ok(
        out[0].display.syntax &&
          out[1]["grid-line"].syntax &&
          out[2]["@media"].syntax,
      );
    },
  },
  {
    name: "Fork and match an inline color",
    make(line) {
      const host = engine(line);
      return () =>
        !!host.fork({}).lexer.matchProperty("color", "#1976d2").matched;
    },
    validate(out) {
      assert.equal(out, true);
    },
  },
];
for (const [name, key, text] of [
  ["Calendar tracks", "grid-template-columns", "repeat(7,minmax(0,1fr))"],
  [
    "Background gradient",
    "background-image",
    "linear-gradient(135deg,red,blue)",
  ],
  ["Panel positioning", "transform", "translateX(-20px)"],
]) {
  cases.push({
    name,
    make(line) {
      const host = engine(line),
        ast = host.parse(text, { context: "value" });
      return () => !!host.lexer.matchProperty(key, ast).matched;
    },
    validate(out) {
      assert.equal(out, true);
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
      fixture + "css-grammar/package-lock.json",
      "css/at-rules.json",
      "css/syntaxes.json",
      "css/properties.json",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
