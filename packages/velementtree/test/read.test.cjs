"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { ElementTree, parse, XML } = require("velementtree");
test("both entry points expose the SDK package and optional API level", async () => {
  const esm = await import("velementtree");
  assert.equal(esm.default.ElementTree, ElementTree);
  assert.equal(esm.parse, parse);
  const doc = parse(
    '<sdk:repository xmlns:sdk="urn:sdk"><localPackage path="platforms;android-35"><type-details><api-level>35</api-level></type-details><display-name>Android &amp; tools</display-name><revision><major>2</major></revision></localPackage></sdk:repository>',
  );
  assert.ok(doc instanceof ElementTree);
  assert.equal(doc.find("./localPackage").get("path"), "platforms;android-35");
  assert.equal(doc.find("./localPackage/type-details/api-level").text, "35");
  assert.equal(doc.findtext("./localPackage/display-name"), "Android & tools");
  assert.equal(doc.findtext("./localPackage/revision/major"), "2");
  assert.equal(doc.find("./localPackage/revision/minor"), null);
  assert.equal(
    doc.findtext("./localPackage/revision/minor", "missing"),
    "missing",
  );
});
test("find the first full sibling match and keep order for wildcard reads", () => {
  const root = XML("<r><p/><p><a>one</a><b/><a>two</a></p></r>");
  assert.equal(root.find("p/a").text, "one");
  assert.deepEqual(
    root.findall("./p/*").map((n) => n.text),
    ["one", "", "two"],
  );
  assert.equal(root.findtext("p/b", "fallback"), "");
  assert.equal(root.find("."), root);
  assert.equal(root.len(), 2);
  assert.equal(root.getItem(1).getchildren()[0], root.find("p/a"));
  for (const path of ["//a", "../p", "./p[1]", "p//a"])
    assert.throws(() => root.find(path), TypeError);
});
test("keep text and tail distinct across CDATA, comments and entities", () => {
  const root = XML(
    Buffer.from(
      "<root>left<![CDATA[<x>]]><a/>right<!--i--> &amp; end<b>text</b>tail</root>",
    ),
  );
  assert.equal(root.text, "left<x>");
  assert.equal(root.tail, null);
  assert.equal(root.find("a").tail, "right & end");
  assert.equal(root.find("b").text, "text");
  assert.equal(root.find("b").tail, "tail");
});
test("only declared attributes are visible, including empty strings", () => {
  const x = XML('<x constructor="defined" __proto__="value" blank=""/>');
  assert.equal(x.get("blank", "missing"), "");
  assert.equal(x.get("constructor"), "defined");
  assert.equal(x.get("__proto__"), "value");
  assert.equal(x.get("toString", "missing"), "missing");
  assert.deepEqual(x.keys(), ["constructor", "__proto__", "blank"]);
  assert.deepEqual(x.items().at(-1), ["blank", ""]);
});
test("an invalid replacement document leaves the last valid root intact", () => {
  const t = new ElementTree();
  assert.equal(t.find("./localPackage"), null);
  const root = t.parse("<sdk/>");
  for (const text of [
    "<bad>",
    "<a/>extra",
    '<x path="a" path="b"/>',
    "<x>&bogus;</x>",
  ]) {
    assert.throws(() => t.parse(text));
    assert.equal(t.getroot(), root);
  }
});
test("read a deep relative path without recursive lookups", () => {
  const depth = 4000;
  const tree = parse(
    "<r>" + "<n>".repeat(depth) + "leaf" + "</n>".repeat(depth) + "</r>",
  );
  assert.equal(tree.findtext("n/".repeat(depth - 1) + "n"), "leaf");
});
