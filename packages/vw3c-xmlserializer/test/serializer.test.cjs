"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const write = require("vw3c-xmlserializer");
const strict = { requireWellFormed: true };
const html = "http://www.w3.org/1999/xhtml",
  xmlns = "http://www.w3.org/2000/xmlns/",
  svg = "http://www.w3.org/2000/svg";
function el(localName, namespaceURI = svg, attributes = [], firstChild = null) {
  return {
    nodeType: 1,
    localName,
    namespaceURI,
    attributes,
    firstChild,
    prefix: null,
  };
}
const a = (localName, value, namespaceURI = null, prefix = null) => ({
  localName,
  value,
  namespaceURI,
  prefix,
});
test("ESM and CommonJS expose one callable and reject non-nodes", async () => {
  assert.equal((await import("vw3c-xmlserializer")).default, write);
  for (const x of [null, {}, "text", { nodeType: 42 }])
    assert.throws(() => write(x), TypeError);
  assert.equal(write({ nodeType: 2 }), "");
});
test("escape attribute whitespace and keep text whitespace", () => {
  const n = el("g", svg, [a("title", '&"<>\t\n\r')], {
    nodeType: 3,
    data: "a & b > c\n",
  });
  assert.equal(
    write(n, strict),
    '<g xmlns="' +
      svg +
      '" title="&amp;&quot;&lt;&gt;&#x9;&#xA;&#xD;">a &amp; b &gt; c\n</g>',
  );
  n.attributes[0].value = "\u0000";
  assert.throws(() => write(n, strict), /character/);
});
test("do not use a generated prefix that is already declared", () => {
  const child = el("g", svg, [a("uri", "123", "urn:icon")]);
  const n = el(
    "svg",
    svg,
    [a("ns1", "urn:other", xmlns, "xmlns"), a("label", "A", "urn:icon")],
    child,
  );
  assert.equal(
    write(n, strict),
    '<svg xmlns="' +
      svg +
      '" xmlns:ns1="urn:other" xmlns:ns2="urn:icon" ns2:label="A"><g ns2:uri="123"/></svg>',
  );
});
test("fragment siblings have separate namespace contexts, with one prefix counter", () => {
  const x = el("x", null, [a("test", "1", "urn:test")]);
  x.nextSibling = el("b", null, [a("test", "2", "urn:test")]);
  assert.equal(
    write({ nodeType: 11, firstChild: x }),
    '<x xmlns:ns1="urn:test" ns1:test="1"/><b xmlns:ns2="urn:test" ns2:test="2"/>',
  );
  assert.equal(write(x), '<x xmlns:ns1="urn:test" ns1:test="1"/>');
});
test("template contents and empty HTML elements use their own closing rules", () => {
  const n = el("template", html);
  n.content = { firstChild: el("br", html) };
  n.content.firstChild.nextSibling = el("span", html);
  assert.equal(
    write(n),
    '<template xmlns="' + html + '"><br /><span></span></template>',
  );
});
test("strict documents reject malformed nodes and preserve valid identifiers", () => {
  for (const n of [
    { nodeType: 9, documentElement: null },
    { nodeType: 8, data: "x--y" },
    { nodeType: 8, data: "-" },
    { nodeType: 3, data: "bad\ud800" },
    { nodeType: 4, data: "]]>" },
    { nodeType: 7, target: "XML", data: "" },
    { nodeType: 7, target: "test", data: "?>" },
    { nodeType: 10, name: "x", publicId: "a&b", systemId: "" },
    el("a:b"),
    el("svg", svg, [a("p", "", xmlns, "xmlns")]),
  ])
    assert.throws(() => write(n, strict));
  assert.equal(
    write({ nodeType: 10, name: "svg", publicId: "", systemId: 'a"b' }, strict),
    "<\u0021DOCTYPE svg SYSTEM 'a\"b'>",
  );
  assert.equal(write({ nodeType: 8, data: "a--b" }), "<!--a--b-->");
});
test("deep input does not depend on JavaScript recursion limits", () => {
  let node = el("path");
  for (let i = 0; i < 20000; i++) node = el("g", svg, [], node);
  const result = write(node, strict);
  assert.equal(
    result,
    '<g xmlns="' +
      svg +
      '">' +
      "<g>".repeat(19999) +
      "<path/>" +
      "</g>".repeat(20000),
  );
});
