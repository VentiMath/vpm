"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { create, stringWriter } = require("vxmlbuilder");
test("root declaration, plist public identifier, and a call to end from a child", async () => {
  const esm = await import("vxmlbuilder");
  assert.equal(esm.default.create, create);
  assert.equal(esm.stringWriter, stringWriter);
  const doc = create("plist");
  doc
    .dec("1.0", "UTF-8")
    .dtd(
      "-//Apple//DTD PLIST 1.0//EN",
      "https://example.invalid/PropertyList.dtd",
    );
  const child = doc
    .att("version", "1.0")
    .ele("dict")
    .ele("key")
    .txt("name")
    .up()
    .ele("string", "A & B");
  assert.equal(
    child.end({ pretty: true }),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "https://example.invalid/PropertyList.dtd">',
      '<plist version="1.0">',
      "  <dict>",
      "    <key>name</key>",
      "    <string>A &amp; B</string>",
      "  </dict>",
      "</plist>",
    ].join("\n"),
  );
  assert.equal(doc.end(), child.end());
});
test("attributes and text use distinct escaping rules", () => {
  const doc = create("𝒳", { headless: true });
  doc
    .att("x", "<>&\"'\t\n\r")
    .att({ enabled: true, rank: 4 })
    .att("enabled", false);
  doc.ele("記号").txt("<&> '\"\n\r\t🙂");
  assert.equal(
    doc.end(),
    '<𝒳 x="&lt;>&amp;&quot;\'&#x9;&#xA;&#xD;" enabled="false" rank="4"><記号>&lt;&amp;&gt; \'"\n&#xD;\t🙂</記号></𝒳>',
  );
});
test("empty data can have an explicit close without affecting neighboring fields", () => {
  const writer = stringWriter({
    writer: {
      element(node, format, level) {
        if (node.name !== "data") return this._element(node, format, level);
        const old = format.allowEmpty;
        try {
          format.allowEmpty = true;
          return this._element(node, format, level);
        } finally {
          format.allowEmpty = old;
        }
      },
    },
  });
  const doc = create("r", { headless: true, writer });
  doc
    .ele("data")
    .raw("")
    .up()
    .ele("key", "")
    .up()
    .ele("data")
    .raw("AQ==")
    .up()
    .ele("false");
  assert.equal(
    doc.end(),
    "<r><data></data><key/><data>AQ==</data><false/></r>",
  );
  assert.equal(
    doc.end({ allowEmpty: true }),
    "<r><data></data><key></key><data>AQ==</data><false></false></r>",
  );
});
test("headless plugin XML, compact and indented output, and trusted raw CDATA", () => {
  const root = create(
    "feature",
    { encoding: "UTF-8", standalone: true },
    null,
    { headless: true },
  );
  root
    .ele("param", { name: "plugin", "android:enabled": true })
    .up()
    .ele("doc")
    .raw("<![CDATA[<x>]]>");
  assert.equal(
    root.end(),
    '<feature><param name="plugin" android:enabled="true"/><doc><![CDATA[<x>]]></doc></feature>',
  );
  assert.equal(
    root.end({ pretty: true, newline: "\r\n", indent: "\t", offset: 1 }),
    '\t<feature>\r\n\t\t<param name="plugin" android:enabled="true"/>\r\n\t\t<doc><![CDATA[<x>]]></doc>\r\n\t</feature>',
  );
});
test("refuse malformed names, invalid characters and invalid header literals", () => {
  for (const name of ["", "0a", "x<x", "x ", "x\n", "\ud800"]) {
    assert.throws(() => create(name), TypeError);
    assert.throws(() => create("d").att(name, 1), TypeError);
  }
  for (const value of ["\0", "\uffff", "\ud800", "\udffe", "a\u0001"]) {
    for (const fn of ["txt", "raw"])
      assert.throws(() => create("d")[fn](value), TypeError);
    assert.throws(() => create("d").att("a", value), TypeError);
  }
  assert.throws(() => create("r").dec("1.0", 'x"?><'), TypeError);
  assert.throws(() => create("r").dtd('x">'), TypeError);
  assert.throws(() => create("r").up(), RangeError);
  assert.equal(
    create("r", { headless: true, invalidCharReplacement: "&" })
      .txt("a\0😅\ud800")
      .end(),
    "<r>a&amp;😅&amp;</r>",
  );
});
test("compact output walks deep trees without recursion", () => {
  let node = create("r", { headless: true });
  for (let i = 0; i < 15000; i++) node = node.ele("n");
  assert.equal(
    node.txt("end").end(),
    "<r>" + "<n>".repeat(15000) + "end" + "</n>".repeat(15000) + "</r>",
  );
});
