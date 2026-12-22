"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "w3c-xmlserializer",
  vpm = "vw3c-xmlserializer";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const vlx = require("../../vlx");
const samples = [
  ["Inline VLX power", "n^6", false, false],
  ["Display VLX sum", "\\sum_{i=1}^n i", true, false],
  ["Strict VLX fraction", "\\frac{a+b}{2}", true, true],
  ["jsdom SVG round trip", "\\sqrt[3]{10}", true, false],
];
const cases = samples.map(([name, tex, display, requireWellFormed], i) => ({
  name,
  make(line) {
    const serialize = load(line);
    control(upstream);
    require.cache[control.resolve(upstream)].exports = serialize;
    const { JSDOM } = control("jsdom");
    const window = new JSDOM("").window;
    const parser = new window.DOMParser(),
      writer = new window.XMLSerializer();
    const source = vlx
      .renderMath(tex, { display, fontSize: 24 })
      .svg.replace(/color="black"/g, 'color="#2b1d0e"');
    const parse = () => parser.parseFromString(source, "image/svg+xml");
    const doc = parse(),
      options = { requireWellFormed };
    assert.equal(doc.documentElement.localName, "svg");
    const bytes = serialize(doc, options);
    assert.equal(bytes, writer.serializeToString(doc));
    assert.ok(
      doc.documentElement.isEqualNode(
        parser.parseFromString(bytes, "image/svg+xml").documentElement,
      ),
    );
    return i === 3
      ? () => writer.serializeToString(parse())
      : () => serialize(doc, options);
  },
  validate(value) {
    assert.ok(
      value.startsWith("<svg ") &&
        value.includes("<path") &&
        value.endsWith("</svg>"),
    );
  },
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "../vxmlchars/index.cjs",
      "../vxmlchars/ed5.cjs",
      "../vxmlchars/ed3.cjs",
      "../vlx/font/glyphs.json",
      ...require("node:fs")
        .readdirSync(root + "/../vlx")
        .filter((f) => f.endsWith(".cjs"))
        .map((f) => "../vlx/" + f),
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
