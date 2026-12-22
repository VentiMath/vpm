"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const original = require("w3c-xmlserializer");
const write = require(directory("vw3c-xmlserializer"));
const { createRequire } = require("node:module");
const local = createRequire(directory("vw3c-xmlserializer") + "/package.json");
assert.equal(local("vxmlchars/xml/1.0/ed5").isChar(10), true);
const seen = new Set();
require.cache[require.resolve("w3c-xmlserializer")].exports = (
  node,
  options,
) => {
  seen.add(options.requireWellFormed);
  return write(node, options);
};
const { JSDOM } = require("jsdom");
const w = new JSDOM("").window,
  d = w.document;
const svg = "http://www.w3.org/2000/svg",
  html = "http://www.w3.org/1999/xhtml",
  math = "http://www.w3.org/1998/Math/MathML";
const xmlns = "http://www.w3.org/2000/xmlns/",
  xml = "http://www.w3.org/XML/1998/namespace",
  xlink = "http://www.w3.org/1999/xlink";
const parser = new w.DOMParser(),
  writer = new w.XMLSerializer();
const parse = (s) => parser.parseFromString(s, "application/xml");
const strict = { requireWellFormed: true };
let matches = 0,
  rejections = 0;
function compare(node) {
  for (const requireWellFormed of [false, true]) {
    const opts = { requireWellFormed };
    const expected = original(node, opts);
    assert.equal(write(node, opts), expected);
    matches++;
  }
}
try {
  for (const source of [
    '<svg xmlns="' +
      svg +
      '" xmlns:xlink="' +
      xlink +
      '"><defs><path id="π" d="M0 0Z"/></defs><use xlink:href="#π"/></svg>',
    '<math xmlns="' +
      math +
      '"><msup><mi>n</mi><mn>6</mn></msup><mo>&lt;</mo><mi>α</mi></math>',
    '<r xmlns="urn:r"><b xmlns="">plain</b><nested xmlns="urn:r"/></r>',
    '<p:r xmlns:p="u"><p:a/><b xmlns="u"><c/></b></p:r>',
    '<r xmlns="u" xmlns:p="u"><p:z/><x/><a xmlns=""><b/></a></r>',
    '<a xmlns:p="a"><b xmlns:p="b" p:test="c"/><p:c/></a>',
    '<doc xml:lang="en"><![CDATA[<x/>]]><?render right?><!--caption--></doc>',
    '<!DOCTYPE svg SYSTEM "svg.dtd"><svg xmlns="' +
      svg +
      '"><title>Area &amp; volume</title></svg>',
  ]) {
    const doc = parse(source);
    assert.notEqual(doc.documentElement.localName, "parsererror");
    compare(doc);
    compare(doc.documentElement);
    assert.equal(writer.serializeToString(doc), original(doc));
    assert.equal(
      doc.documentElement.outerHTML,
      original(doc.documentElement, strict),
    );
    for (const el of doc.querySelectorAll("*")) compare(el);
  }
  // Exercise VLX's actual SVG outlines in CI.
  const renderer = require("../../packages/vlx").createRenderer({
    cacheEntries: 16,
  });
  let outlines = 0;
  for (const tex of [
    "n^6",
    "\\frac{a+b}{2}",
    "\\sqrt[3]{10}",
    "\\mathfrak{p}_i",
    "\\sum_{i=1}^n i",
    "x\\leqslant y",
  ])
    for (const display of [false, true]) {
      const source = renderer
        .renderMath(tex, { display, fontSize: 24 })
        .svg.replace(/color="black"/g, 'color="#2b1d0e"');
      const doc = parser.parseFromString(source, "image/svg+xml");
      assert.equal(doc.documentElement.localName, "svg");
      compare(doc);
      const bytes = writer.serializeToString(doc);
      assert.equal(bytes, original(doc));
      const copy = parse(bytes);
      assert.ok(doc.documentElement.isEqualNode(copy.documentElement));
      outlines += copy.querySelectorAll("path").length;
    }
  assert.ok(outlines > 0);
  const page = new JSDOM(
    '<!doctype html><html><body><template><br><span>π</span></template><div><input checked><wbr><svg><path d="M0 0"/></svg><math><mi>a</mi></math></div></body></html>',
  );
  try {
    compare(page.window.document);
    for (const el of page.window.document.querySelectorAll("*")) compare(el);
  } finally {
    page.window.close();
  }
  const frag = d.createDocumentFragment();
  frag.append(
    d.createTextNode("a < b & c > d"),
    d.createComment("😀"),
    d.createProcessingInstruction("layout", ""),
    d.createElementNS(svg, "svg"),
  );
  compare(frag);
  compare(d.createAttribute("width"));
  const parts = [
    "",
    "<>&",
    '"\t\r\n',
    "π",
    "🖋",
    "\\",
    "1.0e-4",
    " x ",
    "𝔭",
    "'",
    "&amp;",
  ];
  for (const ns of [null, html, svg, math, "urn:example"]) {
    for (const rootName of ["stage", "a-1", "π", "y𐀀"]) {
      for (const childNs of [ns, html, svg, math, null]) {
        for (const part of parts) {
          const el = d.createElementNS(ns, rootName),
            child = d.createElementNS(childNs, "row");
          el.setAttribute("title", part);
          el.setAttributeNS(xml, "xml:lang", "en");
          child.setAttributeNS(xlink, "xlink:href", "#demo");
          child.append(d.createTextNode(part));
          el.append(child, d.createElementNS(ns, "empty"));
          compare(el);
        }
      }
    }
  }
  for (const node of [
    d.createTextNode("\ud800"),
    d.createComment("x-"),
    d.createComment("--"),
    d.implementation.createDocument(null, ""),
    d.createProcessingInstruction("xml", "data"),
  ]) {
    assert.throws(() => original(node, strict));
    assert.throws(() => write(node, strict));
    rejections++;
    assert.equal(write(node), original(node));
  }
  // Regression: an unrelated declaration must survive prefix allocation.
  const conflict = d.createElementNS("urn:a", "a");
  conflict.setAttributeNS(xmlns, "xmlns:ns1", "urn:reserved");
  conflict.setAttributeNS("urn:b", "label", "left");
  const upstream = parse(original(conflict));
  assert.equal(upstream.documentElement.localName, "parsererror");
  const result = parse(writer.serializeToString(conflict)).documentElement;
  assert.equal(result.localName, "a");
  assert.equal(result.lookupNamespaceURI("ns1"), "urn:reserved");
  assert.equal(result.getAttributeNS("urn:b", "label"), "left");
  const dirty = d.createElementNS(svg, "path");
  dirty.setAttribute("d", "x\0y");
  assert.doesNotThrow(() => original(dirty, strict));
  assert.throws(() => write(dirty, strict));
  assert.deepEqual([...seen].sort(), [false, true]);
  console.log(
    matches,
    "serializer comparisons,",
    rejections,
    "strict failures matched, prefix and attribute regressions passed",
  );
} finally {
  w.close();
}
