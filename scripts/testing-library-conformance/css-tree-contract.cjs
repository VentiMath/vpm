"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const actual = require(directory("vcss-tree")),
  original = require("css-tree");
let count = 0;
for (const [context, inputs] of Object.entries({
  selectorList: [
    '.row.active > [data-day="7"]',
    ":scope > button:not([disabled])",
    "ol li:nth-child(2n+1 of .open)",
    "input:checked + label",
    'a[href^="https"]:is(:hover,:focus)',
    "p, p[hidden]",
    "section:has(> .row)",
    ".a\\:b::before",
    "td:nth-of-type(-n+2)",
  ],
  value: [
    "calc(100% - 2rem)",
    "var(--t, red)",
    "var(--x) var(--y)",
    "0 auto 0 1rem",
    "translateX(1px) scale(2)",
    "repeat(7,minmax(0, 1fr))",
    "linear-gradient(to right, red, blue)",
    "rgba(0,0,0,.12)",
    "rgb(1 2 3 / 50%)",
    '"a;b"',
    "1px solid #abc",
    "0 -8px",
    'url("image.png")',
  ],
  rule: ["div.foo{color:red;display:grid!important}"],
  declarationList: ['color:#000; --foo: "abc"; width:1em!important'],
})) {
  for (const s of inputs) {
    const opt = { context, parseValue: context !== "declarationList" };
    const a = original.parse(s, opt),
      b = actual.parse(s, opt);
    assert.equal(actual.generate(b), original.generate(a), s);
    assert.deepEqual(actual.toPlainObject(b), original.toPlainObject(a), s);
    count++;
  }
}
console.log(count, "trees and serializations agree");
require("./css-grammar-caller.cjs")("tree", "treecurrent");
