"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { DOMParser } = require("vxmldom");
const reader = new DOMParser();
test("XML declaration and external plist identifier are metadata", async () => {
  assert.equal((await import("vxmldom")).DOMParser, DOMParser);
  const doc = reader.parseFromString(
    '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "https://example.invalid/no-io.dtd">\n<plist version="1.0"><dict/></plist>\n',
  );
  assert.equal(doc.firstChild.nodeName, "xml");
  assert.equal(doc.doctype.systemId, '"https://example.invalid/no-io.dtd"');
  assert.equal(doc.documentElement.nodeName, "plist");
  assert.equal(doc.documentElement.getAttribute("version"), "1.0");
  assert.equal(doc.documentElement.parentNode, doc);
  assert.equal(doc.documentElement.firstChild.ownerDocument, doc);
  assert.equal(doc.documentElement.lastChild.childNodes.length, 0);
});
test("list access, siblings and mixed content are consistent", () => {
  const doc = reader.parseFromString(
    "<plist><string>A&amp;B<![CDATA[<value>]]><!-- x --><?p check?>𐀀</string></plist>",
    "text/xml",
  );
  const nodes = doc.getElementsByTagName("string");
  const value = nodes.item(0);
  assert.equal(value.textContent, "A&B<value>𐀀");
  assert.equal(nodes.item(1), null);
  assert.deepEqual(
    Array.from(value.childNodes, (n) => n.nodeType),
    [3, 4, 8, 7, 3],
  );
  assert.equal(value.firstChild.nextSibling.previousSibling, value.firstChild);
  assert.equal(value.lastChild.nextSibling, null);
  assert.equal(value.lastChild.parentNode, value);
  assert.equal(value.lastChild.hasChildNodes(), false);
});
test("namespaces, numeric references and attribute spelling", () => {
  const x = reader.parseFromString(
    '<p:dict xmlns:p="urn:dict" id="A&#10;B" constructor="one" __proto__="two"/>',
  ).documentElement;
  assert.equal(x.namespaceURI, "urn:dict");
  assert.equal(x.localName, "dict");
  assert.equal(x.prefix, "p");
  assert.equal(x.getAttribute("id"), "A\nB");
  assert.equal(x.getAttribute("constructor"), "one");
  assert.equal(x.getAttribute("__proto__"), "two");
  assert.equal(x.getAttribute("toString"), null);
});
test("older default and XML 1.0 normalization remain distinct", () => {
  const text = "<string>x\r\ny\u0085z\u2028&#13;</string>";
  assert.equal(
    reader.parseFromString(text).documentElement.textContent,
    "x\ny\nz\n\r",
  );
  let calls = 0;
  const xml10 = new DOMParser({
    normalizeLineEndings: (src) => {
      calls++;
      return src.replace(/\r\n?/g, "\n");
    },
  });
  assert.equal(
    xml10.parseFromString(text).documentElement.textContent,
    "x\ny\u0085z\u2028\r",
  );
  assert.equal(calls, 1);
});
test("reject partial documents, unknown references and internal subsets", () => {
  for (const input of [
    "",
    "<plist><string>x</plist>",
    "<plist/><plist/>",
    "<plist/>oops",
    "<plist>&bad;</plist>",
    "<plist>&#0;</plist>",
    '<plist a="x" a="y"/>',
    '<!DOCTYPE plist [<!ENTITY test "x">]><plist>&test;</plist>',
  ]) {
    assert.throws(() => reader.parseFromString(input));
  }
  assert.throws(() => reader.parseFromString("<br>", "text/html"), TypeError);
  assert.equal(
    reader.parseFromString("<next/>").documentElement.tagName,
    "next",
  );
});
test("deep traversal is iterative", () => {
  const n = 5000,
    doc = reader.parseFromString("<x>".repeat(n) + "a" + "</x>".repeat(n));
  assert.equal(doc.getElementsByTagName("x").length, n);
  assert.equal(doc.documentElement.textContent, "a");
});
