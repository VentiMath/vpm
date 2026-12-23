"use strict";
// Load the real consumers in a new process for each data set. css-tree
// reads its tables at import and cssstyle keeps a module-level lexer.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { directory } = require("./caller.cjs");
const patches = "@csstools/css-syntax-patches-for-csstree",
  local = "vcsstools-css-syntax-patches-for-csstree";
const samples = {
  "line-height": "-1px;normal;120%;1.5",
  gap: "-1px;0;1em 20px",
  "border-width": "-1px;1px;medium;1px -1px",
  "grid-row": "0;-1;span 0;span -1;span 2",
  "flex-grow": "-1;0;1",
  "anchor-name": "--popover;--a,--b;root;none",
  "position-try-fallbacks":
    "flip-block, flip-inline, flip-block flip-inline;none;unknown",
  "position-area": "top;top right;span-all;left right",
  "position-anchor": "--menu;auto;unknown",
  display:
    "grid;inline grid;inline flex;flow-root;table-row;math;grid-lanes;list-item flow-root;flex grid;flex block;block none;-webkit-box",
  "flex-shrink": "0;1;-1;none",
  "grid-column": "1/3;2;span 2;auto;0;1/2/3",
  "grid-template-columns":
    "repeat(7,minmax(0,1fr));56px repeat(7,minmax(0,1fr));repeat(3,1fr);1fr;repeat(0,1fr);none",
  height:
    "fit-content;calc-size(auto,size);contain;min-content;12em;23%;-1px;auto;1fr",
  "max-width": "25rem;none;calc(100% - 20px);-1px",
  "text-align": "justify-all;match-parent;center;bad",
  color:
    "red;currentcolor;transparent;#1976d2;#abcde;rgba(0,0,0,.3);rgb(0 32 255 / 40%);rgb(1 2);oklch(60% .25 20);light-dark(red,blue);contrast-color(red);contrast-color(unknown);color-mix(red,blue);color-mix(in srgb,red,green,blue);CanvasText;ButtonHighlight;WindowText;brand",
  "border-color":
    "red blue;red green yellow black blue;stripes(red 1px,blue 2px);stripes(foo);stripes(red)",
  "border-top-color": "stripes(red 20%, blue 1fr);red blue;#abc",
  background:
    "#fff8;none;rgba(0,0,0,.1);linear-gradient(red,blue);url(image.png) center / cover no-repeat;bad",
  border: "1px solid #333;0;none;solid dashed;blue blue",
  "font-family": 'monospace;"Example Mono", monospace',
  "font-weight": "bold;600;1001",
  padding: "0;2px 0;1em 3% 1rem 0;-1px",
  margin: "0 auto;-1px;auto 0 0 2px;auto auto auto auto auto",
  transform: "translateX(-20px);scale(0);none;translate(10px,20%);what(10px)",
  opacity: "0;50%;2;bad",
};
const cases = Object.entries(samples).flatMap(([prop, items]) =>
  items.split(";").map((value) => [prop, value]),
);
for (const [fn, channels] of Object.entries({
  rgb: "r g b",
  rgba: "r g b",
  hsl: "h s l",
  hsla: "h s l",
  hwb: "h w b",
  oklab: "l a b",
  lab: "l a b",
  lch: "l c h",
  oklch: "l c h",
  color: "srgb r g b",
})) {
  for (const v of [
    channels,
    channels + " / alpha",
    channels + " / 50%",
    "unknown 0 0",
  ])
    cases.push(["color", fn + "(from red " + v + ")"]);
}
function run(mode) {
  function replace(id, value) {
    const path = require.resolve(id);
    require(id);
    require.cache[path].exports = value;
    assert.equal(require(id), value);
  }
  if (mode.includes("data") || mode.includes("latest"))
    for (const kind of ["properties", "syntaxes", "at-rules"]) {
      const part = "/css/" + kind + ".json";
      replace(
        "mdn-data" + part,
        require(
          (mode.includes("latest")
            ? "./css-grammar/node_modules/mdn-data"
            : directory("vmdn-data")) + part,
        ),
      );
    }
  if (mode.includes("patch")) replace(patches, require(directory(local)));
  else if (!mode.includes("current"))
    replace(patches, require("./css-grammar/node_modules/" + patches));
  if (mode.includes("tree"))
    replace("css-tree", require(directory("vcss-tree")));
  const tree = require("css-tree");
  const lexer = tree.fork(require(patches).next).lexer;
  const match = cases.map(
    ([prop, value]) =>
      !!lexer.matchProperty(prop, tree.parse(value, { context: "value" }))
        .matched,
  );
  if (mode.includes("modern"))
    replace("cssstyle", require("./cssstyle-current/node_modules/cssstyle"));
  if (mode.includes("style"))
    replace("cssstyle", require(directory("vcssstyle")));
  const { JSDOM } = require("jsdom");
  const { window } = new JSDOM("<main><span></span></main>"),
    el = window.document.querySelector("span");
  const specified = cases.map(([prop, value]) => {
    el.style.cssText = "";
    el.style.setProperty(prop, value);
    return el.style.cssText;
  });
  el.style.cssText =
    "background-color:#1976d2;color:#fff;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));position-anchor:--menu;transform:translateX(-20px)";
  const style = window.getComputedStyle(el);
  const computed = [
    "color",
    "background-color",
    "display",
    "grid-template-columns",
    "transform",
    "position-anchor",
  ].map((k) => style.getPropertyValue(k));
  assert.equal(computed[0], "rgb(255, 255, 255)");
  assert.equal(computed[1], "rgb(25, 118, 210)");
  window.close();
  return { match, specified, computed };
}
function snapshot(mode) {
  return JSON.parse(
    execFileSync(process.execPath, [__filename, mode], {
      encoding: "utf8",
      timeout: 25000,
    }),
  );
}
if (require.main === module) console.log(JSON.stringify(run(process.argv[2])));
else
  module.exports = function compare(...modes) {
    const control = snapshot("app");
    for (const mode of modes) {
      const candidate = snapshot(mode);
      for (const key of Object.keys(control))
        control[key].forEach((expected, i) =>
          assert.deepEqual(
            candidate[key][i],
            expected,
            mode + " " + key + " " + (key === "computed" ? i : cases[i]),
          ),
        );
      console.log(
        mode,
        cases.length,
        "lexer decisions and specified styles,",
        control.computed.length,
        "computed styles agree",
      );
    }
  };

module.exports.snapshot = snapshot;
module.exports.cases = cases;
