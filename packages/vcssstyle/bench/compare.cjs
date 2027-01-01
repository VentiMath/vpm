"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "cssstyle-current/package.json",
);
const vpm = "vcssstyle",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const cases = [
  [
    "Scroll axis declarations",
    (S) => {
      const style = new S();
      return () => {
        style.writingMode = "horizontal-tb";
        const first = style.getPropertyValue("writing-mode");
        style.setProperty("writing-mode", "vertical-rl");
        return first + "/" + style.writingMode;
      };
    },
  ],
  [
    "Calendar chip",
    (S) => () => {
      const s = new S();
      s.backgroundColor = "#1976d2";
      s.color = "white";
      return s.cssText;
    },
  ],
  [
    "Grid and transform",
    (S) => () => {
      const s = new S();
      s.gridTemplateColumns = "repeat(7,minmax(0,1fr))";
      s.transform = "translateX(-20px)";
      return s.cssText;
    },
  ],
  [
    "Paragraph declarations",
    (S) => () => {
      const s = new S();
      s.cssText = "color:#fff;display:inline flex;margin:0 auto";
      return s.cssText;
    },
  ],
  [
    "Theme variables",
    (S) => {
      const items = Array.from({ length: 16 }, (_, i) => [
        "--accent-" + i,
        "#1976d2",
      ]);
      return () => {
        const s = new S();
        for (const [k, v] of items) s.setProperty(k, v);
        return s.cssText;
      };
    },
  ],
  [
    "Opacity toggle",
    (S) => {
      const s = new S();
      return () => {
        s.opacity = ".5";
        s.opacity = "1";
        return s.cssText;
      };
    },
  ],
  // Sweep beyond the normalized value cache. Check the actual serialized result for each position.
  [
    "Changing widths",
    (S) => {
      const s = new S();
      let i = 0;
      return () => {
        const x = (i++ % 2048) + 1 + "px";
        s.width = x;
        return s.width === x;
      };
    },
  ],
].map(([name, fn]) => {
  const expected = fn(reference.CSSStyleDeclaration)();
  assert.ok(expected);
  return {
    name,
    make(line) {
      return fn(
        (line === upstream ? reference : candidate).CSSStyleDeclaration,
      );
    },
    validate(value) {
      assert.equal(value, expected);
    },
  };
});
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
      fixture + "cssstyle-current/package-lock.json",
      "values.cjs",
      "../vcss-tree/grammar.cjs",
      "../vcss-tree/index.cjs",
      "../vcss-tree/syntax.cjs",
      "../vcsstools-css-syntax-patches-for-csstree/index.cjs",
      "../vasamuzakjp-css-color/index.cjs",
      "../vmdn-data/css",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
