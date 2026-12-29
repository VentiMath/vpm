"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  p = require("vparse5");
test("imports and document skeleton", async () => {
  assert.equal((await import("vparse5")).parse, p.parse);
  const doc = p.parse("<!doctype html><title>&amp;</title><p>A<br>B");
  assert.equal(doc.mode, "no-quirks");
  assert.equal(
    p.serialize(doc),
    "<!DOCTYPE html><html><head><title>&amp;</title></head><body><p>A<br>B</p></body></html>",
  );
  assert.equal(p.parse("").mode, "quirks");
});
test("native and foreign namespaces, first attribute wins", () => {
  const f = p.parseFragment(
    '<svg viewbox="0 0 2 2" VIEWBOX="3"><foreignObject><p>HTML</p></foreignObject><use xlink:href="#mark"/></svg>',
  );
  const [svg] = f.childNodes;
  assert.equal(
    svg.childNodes[0].childNodes[0].namespaceURI,
    "http://www.w3.org/1999/xhtml",
  );
  assert.equal(
    svg.childNodes[1].attrs[0].namespace,
    "http://www.w3.org/1999/xlink",
  );
  assert.equal(
    p.serializeOuter(svg),
    '<svg viewBox="0 0 2 2"><foreignObject><p>HTML</p></foreignObject><use xlink:href="#mark"></use></svg>',
  );
});
test("context-sensitive text, quoted attributes and incomplete tags", () => {
  const part = p.parseFragment(
    '<textarea>\r\n&lt;strong&gt;<b></textarea><script>if(a<b) c("&amp;")</script><p a=">">ok<input b="',
  );
  assert.equal(
    p.serialize(part),
    '<textarea>&lt;strong&gt;&lt;b&gt;</textarea><script>if(a<b) c("&amp;")</script><p a="&gt;">ok</p>',
  );
});
test("source offsets, prototypes, raw closing boundary", () => {
  const s = "<p __proto__=x>🙂</p>\r\n<script>a</scriptx></script>";
  const [p1, , script] = p.parseFragment(s, {
    sourceCodeLocationInfo: true,
  }).childNodes;
  assert.equal(script.sourceCodeLocation.startLine, 2);
  assert.equal(script.sourceCodeLocation.startCol, 1);
  assert.equal(script.sourceCodeLocation.endOffset, s.length);
  assert.equal(script.childNodes[0].value, "a</scriptx>");
  assert.equal(p1.sourceCodeLocation.attrs.__proto__.startOffset, 3);
  assert.equal(p1.sourceCodeLocation.endTag.startOffset, s.indexOf("</p>"));
});
test("table context closes adjacent cells and templates use detached content", () => {
  const table = p.parseFragment("<table></table>").childNodes[0];
  assert.equal(
    p.serialize(p.parseFragment(table, "<td>x<td>y")),
    "<tbody><tr><td>x</td><td>y</td></tr></tbody>",
  );
  const [template] = p.parseFragment(
    "<template><p>draft</p></template>",
  ).childNodes;
  assert.deepEqual(template.childNodes, []);
  assert.equal(template.content.childNodes[0].parentNode, template.content);
  assert.equal(p.serializeOuter(template), "<template><p>draft</p></template>");
});
test("iterative output and bounded open-element depth", () => {
  const s = "<div>".repeat(1000) + "x" + "</div>".repeat(1000);
  assert.equal(p.serialize(p.parseFragment(s)), s);
  assert.throws(() => p.parseFragment("<q>".repeat(2050)), RangeError);
});
