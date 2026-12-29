"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const base = require("parse5"),
  v = require(directory("vparse5"));
const sources = [
  "<b><i>x</b></i>",
  "<p><b>x<p>y",
  "<body><textarea>1</textarea></body><!--end-->",
  "<p>a </p></html><!--tail-->",
  "",
  "plain &amp; text",
  "<!-- start --><!DOCTYPE html><html lang=en><head><title>a &amp; b</title></head><body>text</body></html>",
  "<!doctype html><html><body></body></html>",
  '<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>Paper</title>\n</head>\n<body>\n<h1>Exam</h1>\n</body>\n</html>',
  "<p>alpha<div>beta</div>omega",
  "<p>one<p>two",
  "<a href=abc><b>first</b></a><a>second</a>",
  "<a>one<a>two",
  "<b><i>abc</b>more</i>",
  "<ul><li>one<li>two<ul><li>three</ul></ul>",
  "<dl><dt>x<dd>1<dt>y<dd>2</dl>",
  "<table>x<tr><td>A<td>B<tr><td>2</table>",
  "<table><div>text</div><tr><th>x</tr></table>",
  "<table><col><col><thead><tr><th>A<tbody><tr><td>a</table>",
  "<form><input checked name=foo><textarea>\r\n&lt;strong&gt;</textarea></form>",
  "<template><h2>Header</h2><template>nested</template></template>",
  '<svg viewBox="0 0 9 8"><linearGradient id="g" gradientUnits="userSpaceOnUse"/><path d="M0 1"/><use xlink:href="#g"/></svg>',
  "<svg><foreignObject><div>test</div></foreignObject><text><![CDATA[1 < 2]]></text></svg>",
  "<math><mrow><mi>x</mi><mo>+</mo><mn>2</mn></mrow></math>",
  "<select><optgroup label=a><option>1<option>2<optgroup label=b><option>3</select>",
  '<!doctype html><meta charset=utf-8><style>a>b{content:"&"}</style><script>if(a<b&&b>1){}</script>',
  "<blockquote><pre>\nA\r\nB\rC</pre></blockquote>",
  '<input data-a="&copy=1" data-A="dupe" disabled/>',
  '<custom-element DATA-Foo="a > b">🙂</custom-element>',
  "<p>1 < 2 && 5 > 4 &copy; &#x1F4C8;</p>",
  '<p title="1<2 &amp; 3>1">a&nbsp;b</p>',
  "<main><br><hr>before<img src=image.png/></main>",
  "<noscript><b>disabled</b></noscript>",
  '<span __proto__="yes" constructor="3"></span>',
  "<h1>one<h2>two",
  "<div>\u0000</div>",
  '<div id="truncated',
  '<?xml version="1.0"?><p>x',
  "<button>one<button>two",
  "<p><b>red</b> / <i>green</i></p>",
  "<!--comment-->",
  "<!doctype html><title>x",
];
for (const tag of [
  "div",
  "section",
  "button",
  "b",
  "p",
  "template",
  "li",
  "article",
  "dd",
  "main",
  "summary",
  "fieldset",
  "aside",
  "nav",
  "span",
  "pre",
  "textarea",
  "title",
]) {
  for (const value of [
    "",
    "&amp;",
    "&#65;&#x41;",
    "<em>A</em>",
    "α\n♢",
    "0 < 1 > 0",
    '"quoted"',
    "&notit;",
    "&CounterClockwiseContourIntegral;",
    "&bogus;",
  ]) {
    sources.push(
      "<" +
        tag +
        ' title="' +
        value.replaceAll('"', "&quot;") +
        '" data-x=3>' +
        value +
        "</" +
        tag +
        ">",
    );
  }
}
function structure(n) {
  return [
    n.nodeName,
    n.namespaceURI,
    n.value ?? n.data,
    n.mode,
    n.name,
    n.publicId,
    n.systemId,
    n.attrs,
    n.content ? structure(n.content) : null,
    n.childNodes?.map(structure),
  ];
}
let total = 0,
  failed = 0;
for (const s of sources)
  for (const op of ["parse", "parseFragment"]) {
    const left = base[op](s),
      right = v[op](s);
    try {
      assert.deepEqual(structure(right), structure(left));
      assert.equal(v.serialize(right), base.serialize(left));
      for (const [i, n] of left.childNodes.entries())
        assert.equal(
          v.serializeOuter(right.childNodes[i]),
          base.serializeOuter(n),
        );
    } catch (e) {
      if (++failed < 10)
        console.error(
          op,
          JSON.stringify(s),
          base.serialize(left),
          v.serialize(right),
          e.message.slice(0, 200),
        );
    }
    total++;
  }
assert.equal(failed, 0);
let hits = 0;
require.cache[require.resolve("parse5")].exports = Object.fromEntries(
  ["parse", "parseFragment", "serialize", "serializeOuter"].map((key) => [
    key,
    (...args) => {
      hits |=
        1 <<
        ["parse", "parseFragment", "serialize", "serializeOuter"].indexOf(key);
      return v[key](...args);
    },
  ]),
);
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!DOCTYPE html><body><main>Hi</main>", {
  url: "http://localhost:3000",
  pretendToBeVisual: true,
  includeNodeLocations: true,
});
try {
  const d = dom.window.document;
  const main = d.querySelector("main");
  assert.equal(dom.nodeLocation(main).startOffset, 21);
  assert.equal(dom.nodeLocation(main).endOffset, 36);
  main.innerHTML =
    '<template><strong>&amp;</strong></template><svg viewBox="0 0 1 2"><path/></svg><table></table><textarea></textarea>';
  assert.equal(
    main.querySelector("template").content.firstChild.textContent,
    "&",
  );
  assert.equal(
    main.querySelector("path").namespaceURI,
    "http://www.w3.org/2000/svg",
  );
  const table = main.querySelector("table");
  table.innerHTML = "<tr><td>a<td>b";
  assert.equal(table.rows.length, 1);
  assert.equal(
    table.outerHTML,
    "<table><tbody><tr><td>a</td><td>b</td></tr></tbody></table>",
  );
  main.querySelector("textarea").innerHTML = "&lt;b&gt; <q>";
  assert.equal(main.querySelector("textarea").value, "<b> <q>");
  assert.ok(dom.serialize().includes(main.innerHTML));
  assert.equal(hits, 15);
} finally {
  dom.window.close();
}
console.log(
  total,
  "HTML tree and serialization comparisons, all four jsdom hooks passed",
);
