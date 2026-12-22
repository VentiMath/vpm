const test = require("node:test"),
  a = require("node:assert/strict"),
  d = require("ventities");
test("named references honor context", () => {
  a.equal(
    d.decodeHTML("&copy=1 &notit; &notin; &constructor;"),
    "©=1 ¬it; ∉ &constructor;",
  );
  a.equal(
    d.decodeHTMLAttribute("&copy=1 &notit; &notin;"),
    "&copy=1 &notit; ∉",
  );
  a.equal(d.decodeHTMLStrict("&amp &amp;"), "&amp &");
  a.equal(d.decodeHTML("&fjlig;&acE;"), "fj∾̳");
});
test("numeric references and XML mode", () => {
  a.equal(
    d.decodeHTML("&#0;&#xD800;&#128;&#x1f34f;&#" + "9".repeat(10000) + ";"),
    "��€🍏�",
  );
  a.equal(
    d.decodeXML("&amp;&copy;&#128;&#65"),
    "&amp;".slice(0, 1) + "&copy;\x80&#65",
  );
});
test("parse5 receives consumed length for each code point", () => {
  const out = [],
    dec = new d.EntityDecoder(d.htmlDecodeTree, (...v) => out.push(v));
  dec.startEntity(0);
  a.equal(dec.write("abc&NotEqual", 4), -1);
  a.equal(dec.write("Tilde;.", 0), 15);
  a.deepEqual(out, [
    [8770, 15],
    [824, 15],
  ]);
});
test("quotes are special in attribute context", () => {
  a.equal(d.escapeText('"<> &\xa0'), '"&lt;&gt; &amp;&nbsp;');
  a.equal(d.escapeAttribute('"<> &\xa0'), "&quot;&lt;&gt; &amp;&nbsp;");
});
