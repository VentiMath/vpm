"use strict";
const { directory } = require("./caller.cjs");
const assert = require("node:assert/strict");
const compare = require("./css-grammar-caller.cjs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const dir = directory("vmdn-data");
if (!process.env.VPM_LEAF_INSTALL)
  execFileSync(process.execPath, [path.join(dir, "generate.cjs"), "--check"]);
const modes = ["latest", "data", "datacurrent"];
// Only the workspace has both leaves. A single archive must stand alone.
if (!process.env.VPM_LEAF_INSTALL) modes.push("datapatch");
compare(...modes);
for (const kind of ["at-rules", "properties", "syntaxes"]) {
  const key = "/css/" + kind + ".json";
  const id = require.resolve("mdn-data" + key);
  require(id);
  require.cache[id].exports = require(dir + key);
}
const tree = require("css-tree");
for (const patch of [
  {},
  require("./css-grammar/node_modules/@csstools/css-syntax-patches-for-csstree")
    .next,
  require("@csstools/css-syntax-patches-for-csstree").next,
  ...(process.env.VPM_LEAF_INSTALL
    ? []
    : [require(directory("vcsstools-css-syntax-patches-for-csstree")).next]),
]) {
  const lexer = tree.fork(patch).lexer;
  assert.ok(!lexer.validate(), "all grammar references resolve");
  for (const [key, values] of Object.entries({
    "animation-name": ["auto-fill", "auto-fill-cancel"],
    "border-image": ["none"],
    "caption-side": ["bottom"],
    "grid-auto-columns": ["max-content auto max-content"],
    "grid-auto-rows": ["max-content auto max-content"],
    "scroll-behavior": ["smooth", "auto"],
    "scrollbar-width": ["thin"],
    "will-change": ["background-color", "transform"],
    color: [
      "rgba(1,2,3,.5)",
      "rgb(1 2 3 / 10%)",
      "oklch(60% .1 40)",
      "hsl(20deg 10% 30%)",
      "color-mix(in srgb,red,blue)",
    ],
    "background-image": [
      "linear-gradient(135deg,red,blue)",
      "repeating-linear-gradient(90deg,transparent 0 10%,red 10% 20%)",
    ],
    transform: ["translateX(1px) scale(1.5)", "translate3d(1px,2px,3px)"],
    "grid-template-columns": ["56px repeat(7,minmax(0,1fr))"],
  }))
    for (const value of values)
      assert.ok(lexer.matchProperty(key, value).matched, value);
  assert.ok(lexer.matchAtrulePrelude("keyframes", "slide").matched);
  assert.ok(
    lexer.matchAtrulePrelude("media", "screen and (min-width: 20em)").matched,
  );
  for (const [key, text] of [
    ["font-family", '"Heading"'],
    ["font-display", "swap"],
    ["src", 'url("font.woff2")'],
  ])
    assert.ok(lexer.matchAtruleDescriptor("font-face", key, text).matched);
  assert.ok(
    !lexer.matchAtruleDescriptor("font-face", "font-display", "bad").matched,
  );
}
console.log("CSS Tree checks passed for all host and fork grammar references");
