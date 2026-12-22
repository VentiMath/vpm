"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const candidate = require(directory("vis-potential-custom-element-name"));
const original = require("is-potential-custom-element-name");
let count = 0;
function compare(value) {
  if (candidate(value) !== original(value)) assert.fail(JSON.stringify(value));
  count++;
}
for (let cp = 0; cp <= 0x10ffff; cp++) {
  const c = String.fromCodePoint(cp);
  compare(c + "-paper");
  compare("m" + c + "-sheet");
  compare("m-" + c);
}
const atoms = [
  "a",
  "b",
  "-",
  "_",
  "9",
  "A",
  "·",
  ":",
  "π",
  "𐀀",
  "\ud800",
  "\udc00",
  "\n",
  "\u037e",
];
for (const a of atoms)
  for (const b of atoms)
    for (const c of atoms) for (const d of atoms) compare(a + b + c + d);
for (const value of [
  undefined,
  null,
  false,
  1,
  {},
  ["a-"],
  {
    toString() {
      return "exam-card";
    },
  },
])
  compare(value);
const calls = [];
require.cache[require.resolve("is-potential-custom-element-name")].exports = (
  value,
) => {
  calls.push(value);
  const result = candidate(value);
  assert.equal(result, original(value));
  return result;
};
const { JSDOM } = require("jsdom");
const windows = [new JSDOM().window, new JSDOM().window];
try {
  const [app, print] = windows;
  const d = app.document;
  for (const name of ["div", "span", "input", "td", "label", "html"])
    assert.equal(d.createElement(name).localName, name);
  assert.ok(d.createElement("documentmock") instanceof app.HTMLUnknownElement);
  const el = d.createElement("paper-sheet");
  assert.ok(el instanceof app.HTMLElement);
  assert.ok(!(el instanceof app.HTMLUnknownElement));
  d.body.appendChild(el);
  class Sheet extends app.HTMLElement {}
  app.customElements.define("paper-sheet", Sheet);
  assert.ok(el instanceof Sheet);
  assert.equal(print.customElements.get("paper-sheet"), undefined);
  assert.equal(app.customElements.get("paper-sheet"), Sheet);
  const pending = print.document.createElement("paper-sheet");
  assert.ok(!(pending instanceof Sheet));
  class Copy extends print.HTMLElement {}
  print.customElements.define("paper-sheet", Copy);
  print.customElements.upgrade(pending);
  assert.ok(pending instanceof Copy);
  for (const tag of [
    "annotation-xml",
    "color-profile",
    "font-face",
    "font-face-src",
    "font-face-uri",
    "font-face-format",
    "font-face-name",
    "missing-glyph",
  ]) {
    assert.equal(candidate(tag), true);
    assert.throws(
      () => app.customElements.define(tag, class extends app.HTMLElement {}),
      { name: "SyntaxError" },
    );
    assert.ok(!calls.includes(tag));
  }
  for (const tag of ["paper", "x-Y", "2-a", "m-:", "x- "]) {
    assert.throws(
      () => app.customElements.define(tag, class extends app.HTMLElement {}),
      { name: "SyntaxError" },
    );
  }
  for (const tag of ["x-", "x-a.b", "m-📖", "z-π"])
    app.customElements.define(tag, class extends app.HTMLElement {});
  assert.ok(
    calls.includes("paper-sheet") &&
      calls.includes("div") &&
      calls.includes("documentmock"),
  );
} finally {
  for (const w of windows) w.close();
}
console.log(
  count,
  "direct comparisons and",
  calls.length,
  "jsdom checks across two registries",
);
