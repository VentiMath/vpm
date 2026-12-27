"use strict";
const assert = require("node:assert/strict");
const { candidate, consumer } = require("./fixture.cjs");
const { records } = require("./records.cjs");
const impl = candidate("vxmldom");
const cases = records();
let reads = 0;
for (const label of ["plist", "plist-current"]) {
  const reference = consumer(label);
  const subject = consumer(label, { "@xmldom/xmldom": impl });
  const samples = cases.map((obj) => reference.build(obj));
  const extras = [
    "<string>a &amp; b &#x1F4D2; &#10; c</string>",
    "<string>one<!-- ignore --><![CDATA[ <b> ]]><?test x?>two</string>",
    "<string>a\r\nb\rc</string>",
    "<string>hello\u0085you\u2028too</string>",
    "<dict><key>flag</key><!--break--><false/><key>empty</key><string/></dict>",
    "<data>Y W\n J j</data>",
    "<array><integer>-15</integer><real>8.25</real><date>2025-02-18T00:00:00Z</date></array>",
  ];
  for (const body of extras)
    samples.push('<plist version="1.0">' + body + "</plist>");
  for (const xml of samples) {
    const expected = reference.parse(xml);
    assert.deepEqual(subject.parse(xml), expected);
    reads++;
  }
}
const { DOMParser } = require("xmldom-current");
function snapshot(Parser, text) {
  const doc = new Parser().parseFromString(text, "text/xml");
  return Array.from(doc.getElementsByTagName("*"), (el) => [
    el.nodeName,
    el.getAttribute("version"),
    el.textContent,
    Array.from(el.childNodes, (n) => [n.nodeType, n.nodeName, n.nodeValue]),
  ]);
}
const classic = consumer("plist");
for (const record of cases) {
  const text = classic.build(record);
  assert.deepEqual(snapshot(impl.DOMParser, text), snapshot(DOMParser, text));
}
console.log(
  reads,
  "property-list reads on two caller versions and",
  cases.length,
  "DOM projections passed",
);
// The legacy reader returns a value even if the XML has an invalid character
// reference or text after the root. Neither is a complete, valid document.
const pinned = consumer("plist");
const strict = consumer("plist", { "@xmldom/xmldom": impl });
for (const [xml, recovered] of [
  ["<plist><string>&#0;</string></plist>", "\0"],
  ["<plist><string>X</string></plist>tail", "X"],
]) {
  assert.equal(pinned.parse(xml), recovered);
  assert.throws(() => strict.parse(xml));
}
