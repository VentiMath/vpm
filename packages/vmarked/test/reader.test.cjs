"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const { marked, parse, Lexer, Renderer } = require("vmarked");
test("entry points and isolated heading identifiers", async () => {
  const esm = await import("vmarked");
  assert.equal(esm.marked, marked);
  assert.equal(esm.default, parse);
  assert.equal(esm.Lexer, Lexer);
  assert.equal(esm.Renderer, Renderer);
  const doc = "# Intro\n# Intro\n# Intro-1\n# Intro";
  const html = parse(doc);
  assert.equal(parse(doc), html);
  assert.deepEqual(
    [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]),
    ["intro", "intro-1", "intro-1-1", "intro-2"],
  );
});
test("first forward definition wins and inherited names are ordinary keys", () => {
  const doc =
    "[index][constructor] and [page][X]\n\n[x]: /one\n[X]: /two\n[constructor]: /own";
  const lexer = new Lexer();
  const tokens = lexer.lex(doc);
  assert.equal(lexer.inlineQueue.length, 0);
  assert.equal(tokens.links.x.href, "/one");
  assert.equal(
    parse(doc),
    '<p><a href="/own">index</a> and <a href="/one">page</a></p>\n',
  );
  assert.equal(parse("[page][X]"), "<p>[page][X]</p>\n");
});
test("override the heading hook for this document only", () => {
  const r = new Renderer();
  r.heading = (html, n) => "<h" + n + ">" + html + "</h" + n + ">";
  assert.equal(marked("#### `x`", { renderer: r }), "<h4><code>x</code></h4>");
  assert.match(marked("#### x"), /id="x"/);
});
test("fenced code passes its language and never double-escapes spans", () => {
  const input = "```ts demo\nx < y\n```";
  const html = marked(input, {
    highlight(text, lang) {
      assert.deepEqual([text, lang], ["x < y", "ts"]);
      return "<i>ok</i>";
    },
  });
  assert.equal(
    html,
    '<pre><code class="language-ts"><i>ok</i>\n</code></pre>\n',
  );
  assert.match(marked(input, { highlight: (s) => s }), /x &lt; y/);
  assert.equal(marked("`&amp;`"), "<p><code>&amp;amp;</code></p>\n");
});
test("delimiters stay local to code and link destinations", () => {
  assert.equal(
    marked("**x `*` [a](./doc_(v1)) *y***"),
    '<p><strong>x <code>*</code> <a href="./doc_(v1)">a</a> <em>y</em></strong></p>\n',
  );
  assert.equal(
    marked("field_name_here \\*word\\*"),
    "<p>field_name_here *word*</p>\n",
  );
  assert.equal(marked("a\nb", { breaks: true }), "<p>a<br>b</p>\n");
});
test("lists and GFM tables", () => {
  assert.equal(
    marked("- [x] ready\n  - note"),
    '<ul>\n<li><input checked="" disabled="" type="checkbox"> ready<ul>\n<li>note</li>\n</ul>\n</li>\n</ul>\n',
  );
  assert.match(
    marked("| name | value |\n|:--|--:|\n|a\\|b| **2** |"),
    /<td align="left">a\|b<\/td>\n<td align="right"><strong>2<\/strong><\/td>/,
  );
  assert.doesNotMatch(marked("x | y\n--|---", { gfm: false }), /<table>/);
});
test("trusted markup remains literal and unsupported modes fail explicitly", () => {
  assert.equal(marked("<div>contents</div>"), "<div>contents</div>");
  assert.throws(() => marked(undefined), TypeError);
  for (const option of [
    "sanitize",
    "pedantic",
    "async",
    "smartypants",
    "custom",
  ]) {
    assert.throws(() => marked("hello", { [option]: true }), TypeError);
  }
  assert.throws(
    () => marked("~~~ts\nhello\n~~~", { highlight: async () => "" }),
    TypeError,
  );
  assert.throws(() => marked("> ".repeat(80) + "deep"), RangeError);
});
test("a long run of literal characters and unclosed code stays intact", () => {
  const text = "*".repeat(4096) + " x " + "`".repeat(2048);
  assert.equal(marked(text), "<p>" + text + "</p>\n");
});
test("consume only a complete reference title on the adjacent line", () => {
  const source = "[Open][ref]\n\n[ref]: /settings\n";
  for (const title of ['"Details"', "'Details'", "(Details)"]) {
    assert.equal(
      parse(source + "  " + title),
      '<p><a href="/settings" title="Details">Open</a></p>\n',
    );
  }
  assert.equal(
    parse(source + ' "A \\"title\\""'),
    '<p><a href="/settings" title="A &quot;title&quot;">Open</a></p>\n',
  );
  for (const extra of [
    '"one" "two"',
    '("unfinished"',
    '"Title" text',
    '\n"Separate"',
  ]) {
    assert.equal(
      parse(source + extra),
      '<p><a href="/settings">Open</a></p>\n' + parse(extra.trim()),
    );
  }
  assert.equal(
    parse(source.trimEnd() + ' "First"\n"Next"'),
    '<p><a href="/settings" title="First">Open</a></p>\n<p>&quot;Next&quot;</p>\n',
  );
});
test("angle autolinks escape query separators exactly once", () => {
  const url = "https://example.org/?q=1&x=2";
  const escaped = url.replace("&", "&amp;");
  for (const link of [url, escaped])
    assert.equal(
      parse("<" + link + ">"),
      '<p><a href="' + escaped + '">' + escaped + "</a></p>\n",
    );
  assert.equal(
    parse(url),
    '<p><a href="' + url + '">' + escaped + "</a></p>\n",
  );
});
test("loose checklist paragraphs separate the checkbox from their text", () => {
  const html = parse("- [x] done\n\n  note\n\n- [ ] pending");
  assert.match(html, /type="checkbox"> \ndone<\/p>\n<p>note<\/p>/);
  assert.match(html, /type="checkbox"> \npending<\/p>/);
  assert.match(parse("- [x] done"), /type="checkbox"> done<\/li>/);
});
