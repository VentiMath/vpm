"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const xml = require(directory("vxml-name-validator"));
const original = require("xml-name-validator");

let count = 0;
function compare(key, text) {
  if (xml[key](text) !== original[key](text))
    assert.fail(key + " differs on " + JSON.stringify(text));
  count++;
}
for (let n = 0; n <= 0x10ffff; n++) {
  const s = String.fromCodePoint(n);
  compare("name", s);
  compare("name", "x" + s);
  compare("qname", s + ":mi");
  compare("qname", "svg:" + s);
  compare("qname", "v:x" + s);
}
const atoms = [
  "",
  ":",
  "a",
  "9",
  "-",
  "\u200c",
  "\u037e",
  "\u0300",
  "𐀀",
  "\udc00",
  "\ud800",
  "_",
  "💬",
  "\n",
  "\ufffd",
  "\0",
];
for (const a of atoms)
  for (const b of atoms)
    for (const c of atoms) {
      compare("name", a + b + c);
      compare("qname", a + b + c);
    }
for (const value of [
  undefined,
  null,
  true,
  -1,
  {},
  ["g"],
  {
    toString() {
      return "p:a";
    },
  },
]) {
  compare("name", value);
  compare("qname", value);
}

// Forward the installed caller's actual names and verify each predicate it invokes.
const calls = { name: 0, qname: 0 };
const traced = {};
for (const key of Object.keys(calls))
  traced[key] = (value) => {
    calls[key]++;
    const result = xml[key](value);
    assert.equal(result, original[key](value));
    return result;
  };
require.cache[require.resolve("xml-name-validator")].exports = traced;
const { JSDOM } = require("jsdom");
for (const html of [
  "",
  "<!doctype html><body><article>Paper</article></body>",
]) {
  const w = new JSDOM(html).window;
  try {
    const d = w.document;
    const sheet = d.createElement("div");
    sheet.setAttribute("data-direction", "ltr");
    sheet.setAttribute("aria-label", "Preview");
    const svg = d.createElementNS("http://www.w3.org/2000/svg", "svg:g");
    svg.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", "#shape");
    const math = d.createElementNS(
      "http://www.w3.org/1998/Math/MathML",
      "mrow",
    );
    sheet.append(svg, math);
    d.body.appendChild(sheet);
    // Prefixes can change on serialization. Check the expanded name.
    const copy = new w.DOMParser().parseFromString(
      new w.XMLSerializer().serializeToString(sheet),
      "application/xml",
    );
    assert.equal(
      copy
        .getElementsByTagNameNS("http://www.w3.org/2000/svg", "g")[0]
        .getAttributeNS("http://www.w3.org/1999/xlink", "href"),
      "#shape",
    );
    assert.equal(svg.prefix, "svg");
    assert.equal(sheet.dataset.direction, "ltr");
    assert.equal(d.createElement("𝔭").localName, "𝔭");
    assert.throws(() => sheet.setAttribute("two words", "x"), {
      name: "InvalidCharacterError",
    });
    assert.throws(() => d.createElementNS("urn:test", "x:9"), {
      name: "InvalidCharacterError",
    });
    assert.throws(() => d.createElementNS(null, "v:g"), {
      name: "NamespaceError",
    });
    assert.throws(() => d.createElementNS("urn:test", "xml:lang"), {
      name: "NamespaceError",
    });
  } finally {
    w.close();
  }
}
assert.ok(calls.name > 0 && calls.qname > 0);
console.log(count, "direct comparisons plus live jsdom calls", calls);
