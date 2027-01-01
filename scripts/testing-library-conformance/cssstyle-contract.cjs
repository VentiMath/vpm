"use strict";
const { directory } = require("./caller.cjs");
const assert = require("node:assert/strict");
const { cases, snapshot } = require("./css-grammar-caller.cjs");
const app = snapshot("app"),
  current = snapshot("modern"),
  candidate = snapshot("treestyle");
for (const mode of [app, current]) {
  assert.deepEqual(candidate.computed, mode.computed);
  assert.deepEqual(candidate.match, mode.match);
}
for (let i = 0; i < cases.length; i++) {
  const [prop, value] = cases[i];
  if (prop === "grid-row" && value === "-1") {
    // Negative lines count from the end of the explicit grid.
    assert.equal(app.specified[i], "grid-row: -1;");
    assert.equal(current.specified[i], "");
    assert.equal(candidate.specified[i], app.specified[i]);
  } else {
    if (prop === "gap" && value === "0") {
      assert.equal(app.specified[i], "gap: 0;");
      assert.equal(current.specified[i], "gap: 0px;");
    } else
      assert.equal(app.specified[i], current.specified[i], cases[i].join(" "));
    assert.equal(
      candidate.specified[i],
      current.specified[i],
      cases[i].join(" "),
    );
  }
}
const { CSSStyleDeclaration: V } = require(directory("vcssstyle"));
const {
  CSSStyleDeclaration: C,
} = require("./cssstyle-current/node_modules/cssstyle");
function view(Type, text) {
  const changes = [];
  const s = new Type((v) => changes.push(v));
  s.cssText = text;
  return [
    s.cssText,
    changes,
    Array.from({ length: s.length }, (_, i) => [
      s.item(i),
      s[i],
      s.getPropertyValue(s[i]),
      s.getPropertyPriority(s[i]),
    ]),
  ];
}
const legacy = require("cssstyle").CSSStyleDeclaration;
for (const value of [
  "horizontal-tb",
  "vertical-rl",
  "VERTICAL-LR",
  "sideways-rl",
  "sideways-lr",
  "lr",
  "rl",
  "tb",
  "lr-tb",
  "rl-tb",
  "tb-rl",
  "initial",
  "inherit",
  "unset",
  "vertical",
  "horizontal-rl",
  "tb-lr",
]) {
  const input = "display:flex;writing-mode:" + value;
  for (const reference of [legacy, C])
    assert.deepEqual(view(V, input), view(reference, input), input);
}
const pages = [
  "background-color:#1976d2;color:#fff;display:inline flex",
  "margin:1em 2rem;padding:0 6px",
  "font:italic 14px/2 serif",
  "border:1px solid #333",
  "background: url(/events/3.png) center/cover no-repeat",
  "flex:1;grid-template-columns:repeat(7,minmax(0,1fr))",
  "position:absolute!important; transform:translateX(-20px)",
  "inset:0;min-width:0;--my-Token: blue",
  "font-size:1.00em; height:calc(100% - 40px - 6px)",
];
for (const page of pages) assert.deepEqual(view(V, page), view(C, page), page);
for (const [key, value] of [
  ["border-color", "var(--palette, rgba(0, 0, 0, 0.12))"],
  ["color", "var(--text)"],
]) {
  const upstream = new C(),
    vpm = new V();
  for (const style of [upstream, vpm])
    style.setProperty(key, value, "important");
  assert.equal(upstream.getPropertyPriority(key), "");
  assert.equal(vpm.getPropertyPriority(key), "important");
  assert.equal(vpm.getPropertyValue(key), upstream.getPropertyValue(key));
}
for (const prop of [
  "width",
  "min-height",
  "max-width",
  "height",
  "top",
  "font-size",
  "padding-right",
  "margin-bottom",
]) {
  const upstream = new C(),
    vpm = new V();
  for (const v of [
    "12px",
    "0px",
    "4.5rem",
    "300vw",
    "1vh",
    "0.25em",
    "75%",
    "-1px",
    "4.50px",
    "3px trailing",
    "24",
    ".8px",
    "0",
    "10PX",
  ]) {
    for (const s of [upstream, vpm]) s.setProperty(prop, v);
    assert.equal(
      vpm.getPropertyValue(prop),
      upstream.getPropertyValue(prop),
      prop + " " + v,
    );
  }
}
const file = require.resolve("cssstyle");
require(file);
require.cache[file].exports = require(directory("vcssstyle"));
const { window } = new (require("jsdom").JSDOM)(
  '<main><button class="chip"></button></main>',
);
try {
  const el = window.document.querySelector("main > .chip");
  assert.ok(el.style instanceof V);
  el.style.cssText = "color:white;background-color:#1976d2";
  assert.equal(el.getAttribute("style"), el.style.cssText);
  assert.equal(
    window.getComputedStyle(el).backgroundColor,
    "rgb(25, 118, 210)",
  );
  el.setAttribute("style", "display:grid;grid-column:2/3");
  assert.equal(el.style.color, "");
  assert.equal(el.style.gridColumn, "2/3");
  el.style.removeProperty("display");
  assert.equal(el.getAttribute("style"), "grid-column: 2/3;");
} finally {
  window.close();
}
console.log(
  cases.length,
  "CSS declarations, 6 computed properties, 9 callback and index snapshots, priority and DOM updates checked",
);
