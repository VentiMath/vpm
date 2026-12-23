"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const app = require("./cssom/node_modules/cssom-app"),
  current = require("./cssom/node_modules/@acemir/cssom"),
  vpm = require(directory("vacemir-cssom"));
const inputs = [
  "a,b{color:#fff;display:flex}",
  '@import "colors.css" screen;@media screen,print{a{color:red}b{width:40%}}',
  "@media screen and (min-width:640px){.sheet{display:grid}}",
  "@layer base, math; @layer math{.card{opacity:.4}}",
  "@supports (display:grid){.days{grid-template-columns:repeat(7,minmax(0,1fr))}}",
  "@container notes (width > 300px){.note{width:100%}}",
  "@scope (.panel) to (.end){a{display:block}}",
  "@keyframes fade{from{opacity:0}50%, to{opacity:1}}",
  "@-webkit-keyframes show{0%{opacity:0}100%{opacity:1}}",
  "a{color:red;&:hover{color:blue}display:none}",
  "[role=button]:not(.closed,.disabled){--shade:var(--secondary, red);color:var(--ink)}",
  '@namespace svg url("http://www.w3.org/2000/svg");.icon{opacity:1}',
  ":root{" +
    Array.from({ length: 96 }, (_, i) => "--palette-" + i + ":#1976d2").join(
      ";",
    ) +
    "}",
];
function summary(m, src) {
  const sheet = m.parse(src);
  function visit(owner) {
    return Array.from(owner.cssRules ?? [], (r) => [
      r.constructor.name,
      r.type,
      r.cssText,
      r.selectorText,
      r.conditionText,
      r.parentStyleSheet === sheet,
      r.parentRule === (owner === sheet ? null : owner),
      visit(r),
    ]);
  }
  return [String(sheet), visit(sheet)];
}
for (const text of inputs)
  for (const orig of [app, current]) {
    const expected = summary(orig, text);
    // 0.10.1 adds a space after feature colons. Check the original 0.9.31
    // spelling separately and compare the rest of the hierarchy in full.
    if (orig === app && /min-width:640px|display:grid\)/.test(text)) {
      const spaced = text
        .replace("min-width:640px", "min-width: 640px")
        .replace("display:grid)", "display: grid)");
      assert.notEqual(expected[0], summary(current, text)[0]);
      assert.deepEqual(summary(vpm, text), summary(app, spaced));
    } else assert.deepEqual(summary(vpm, text), expected, text);
  }
// Isolate the parser by holding the declaration engine constant.
current.setCSSStyleDeclaration(vpm.CSSStyleDeclaration);
try {
  for (const tag of [
    ".row",
    "[type=text i]",
    ":is(a,b)",
    ".root > button:hover",
  ])
    for (const body of [
      "color:#123",
      "background-color:var(--bg)!important",
      "inset:0;position:absolute",
      "padding:2px 4px;--size:2em",
      "opacity:0.8;transform:translateX(10px)",
    ])
      for (const query of ["", "screen", "print", "(min-width: 600px)"]) {
        const src = tag + "{" + body + "}",
          css = query ? "@media " + query + "{" + src + "}" : src;
        assert.deepEqual(summary(vpm, css), summary(current, css), css);
      }
} finally {
  current.resetCSSStyleDeclaration();
}
const path = require.resolve("@acemir/cssom");
require(path);
require.cache[path].exports = vpm;
const { window } = new (require("jsdom").JSDOM)(
  "<style>.item{color:red}@media screen{.item{color:blue}}</style><p class=item>text</p>",
);
try {
  const { document: d } = window,
    p = d.querySelector(".item"),
    sheet = d.styleSheets[0];
  assert.ok(sheet instanceof vpm.CSSStyleSheet);
  assert.equal(window.getComputedStyle(p).color, "rgb(0, 0, 255)");
  const list = sheet.cssRules;
  const index = sheet.insertRule(":root {--navbar-paper: white}", list.length);
  assert.equal(
    list.item(index).style.getPropertyValue("--navbar-paper"),
    "white",
  );
  sheet.deleteRule(index);
  assert.equal(list.length, 2);
  d.querySelector("style").remove();
  assert.equal(d.styleSheets.length, 0);
} finally {
  window.close();
}
console.log(
  inputs.length,
  "CSSOM controls on both versions, 80 same-engine comparisons and jsdom style element lifecycle passed",
);
