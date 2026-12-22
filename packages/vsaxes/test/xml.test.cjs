const test = require("node:test"),
  a = require("node:assert/strict"),
  { SaxesParser } = require("vsaxes");
test("scope, late declarations, fragment and reuse", () => {
  const p = new SaxesParser({
      xmlns: true,
      fragment: true,
      resolvePrefix: (n) => (n === "p" ? "outside" : undefined),
    }),
    tags = [];
  p.on("opentag", (t) => tags.push(t));
  for (const c of '<p:n p:x="&#9;" xmlns:p="in"><p:m/></p:n><p:n/>') p.write(c);
  p.close().write("<p:k/>").close();
  a.deepEqual(
    tags.map((t) => t.uri),
    ["in", "in", "outside", "outside"],
  );
  a.equal(tags[0].attributes["p:x"].value, "\t");
});
test("reject non-XML and duplicate expanded names", () => {
  for (const input of [
    "<a>&constructor;</a>",
    "<a><![CDATA[",
    '<x a="a"b="b"/>',
    "<a>]]></a>",
    "<a>\uD834</a>",
    "<a>&#xD800;</a>",
    '<a xmlns:x="x" xmlns:y="x" x:a="" y:a=""/>',
    '<a xmlns:xml="u"/>',
    "<a:b:c/>",
    "<x/><y/>",
    "<a><b></a>",
    "<r><!--bad--x--></r>",
    "<a>\u0004</a>",
    "<x>&#0;</x>",
  ])
    a.throws(
      () => new SaxesParser({ xmlns: true }).write(input).close(),
      input,
    );
});
test("entities are single pass and independent across documents", () => {
  const p = new SaxesParser(),
    out = [];
  p.on("doctype", () => (p.ENTITIES.key = "&amp;"));
  p.on("text", (t) => out.push(t));
  p.write('<!DOCTYPE x [<!ENTITY key "&amp;">]><x>&key;</x>').close();
  a.deepEqual(out, ["&amp;"]);
  a.throws(() => p.write("<x>&key;</x>"));
});
test("XML 1.1 literal and referenced controls", () => {
  const p = new SaxesParser();
  let text;
  p.on("text", (v) => (text = v));
  p.write('<?xml version="1.1"?><a>&#x1;\x85</a>').close();
  a.equal(text, "\x01\n");
});
test("handles deep nesting without recursive calls", () => {
  const p = new SaxesParser();
  p.write("<a>".repeat(10000) + "</a>".repeat(10000)).close();
});
