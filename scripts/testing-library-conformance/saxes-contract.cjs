"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  base = require("saxes"),
  v = require(directory("vsaxes"));
function trace(api, opt, ...parts) {
  const p = new api.SaxesParser(opt),
    out = [];
  for (const name of base.EVENTS)
    if (name !== "error")
      p.on(name, (value) =>
        out.push(JSON.parse(JSON.stringify([name, value]))),
      );
  for (const part of parts) p.write(part);
  p.close();
  return out;
}
let splits = 0;
for (const [source, opt] of [
  [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n<r a="a&#13;&#x9;\tb">🍎&amp;&lt;&#x1F34F;<![CDATA[x>y]]><!-- ok --><?q abc ?></r>',
    { xmlns: true },
  ],
  ['<!DOCTYPE doc [<!-- x > --><!ENTITY t "x>">]><doc><x /></doc>', {}],
  [
    '<p:svg xmlns:p="svg" xmlns="g"><x a:k="v" xmlns:a="x" xml:lang="de"><p:r xmlns:p="q"/></x><p:r/></p:svg>',
    { xmlns: true },
  ],
  ['<a b="c"/>text<b/>', { fragment: true }],
  [
    "<g:p/>text<d/>",
    {
      fragment: true,
      xmlns: true,
      resolvePrefix: (x) => (x === "g" ? "urn:g" : undefined),
    },
  ],
  ['<?xml version="1.1"?><r>&#x1;\x85</r>', {}],
]) {
  const expected = trace(base, opt, source);
  for (let i = 0; i <= source.length; i++) {
    a.deepEqual(trace(v, opt, source.slice(0, i), source.slice(i)), expected);
    splits++;
  }
  a.deepEqual(trace(v, opt, ...source.split("")), expected);
}
for (const bad of [
  "<x>",
  "<r>&bogus;</r>",
  '<r a="1" a="2"/>',
  "<x:t/>",
  "<a><b></a>",
  "<r>\0</r>",
  "<r><!-- a--b --></r>",
  '<a x="&amp"/>',
])
  for (const api of [base, v]) a.throws(() => trace(api, { xmlns: true }, bad));
let parsers = 0;
require.cache[require.resolve("saxes")].exports = {
  SaxesParser: class extends v.SaxesParser {
    constructor(o) {
      super(o);
      parsers++;
    }
  },
};
const { JSDOM } = require("jsdom"),
  w = new JSDOM("").window,
  parser = new w.DOMParser(),
  writer = new w.XMLSerializer();
try {
  const parse = (s) => parser.parseFromString(s, "image/svg+xml");
  const dt = parse('<!DOCTYPE svg [<!ENTITY sym "α">]><svg><g>&sym;</g></svg>');
  a.equal(dt.documentElement.textContent, "α");
  const frag = parse('<svg xmlns="urn:test" xmlns:p="urn:inner"/>');
  frag.documentElement.innerHTML = "<p:g/>";
  a.equal(frag.documentElement.firstChild.namespaceURI, "urn:inner");
  a.equal(parse("<bad>").documentElement.localName, "parsererror");
  const renderer = require("../../packages/vlx").createRenderer({
    cacheEntries: 16,
  });
  let paths = 0;
  for (const tex of [
    "n^6",
    "\\frac{a+b}{2}",
    "\\sqrt[3]{10}",
    "\\mathfrak{p}_i",
    "\\sum_{i=1}^n i",
    "x\\leqslant y",
  ])
    for (const display of [false, true]) {
      const s = renderer.renderMath(tex, { display, fontSize: 24 }).svg;
      const doc = parse(s);
      a.equal(doc.documentElement.localName, "svg");
      a.ok(doc.isEqualNode(parse(writer.serializeToString(doc))));
      paths += doc.querySelectorAll("path").length;
    }
  a.equal(paths, 42);
  a.ok(parsers >= 28);
  console.log({ splits, paths, parsers });
} finally {
  w.close();
}
