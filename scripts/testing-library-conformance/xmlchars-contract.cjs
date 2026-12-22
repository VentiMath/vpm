"use strict";
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { directory } = require("./caller.cjs");
const local = createRequire(directory("vxmlchars") + "/package.json");
const paths = ["xml/1.0/ed5", "xml/1.1/ed2", "xmlns/1.0/ed3"];
const observed = new Map();
let count = 0,
  tokens = 0;
for (const path of paths) {
  const baseline = require("xmlchars/" + path);
  const next = local("vxmlchars/" + path);
  assert.deepEqual(Object.keys(next).sort(), Object.keys(baseline).sort());
  if (baseline.S_LIST) assert.deepEqual(next.S_LIST, baseline.S_LIST);
  const api = { ...next };
  for (const key of Object.keys(next)) {
    if (typeof next[key] === "function") {
      const actual = next[key],
        ref = baseline[key];
      for (let cp = 0; cp <= 0x10ffff; cp++) {
        if (actual(cp) !== ref(cp)) assert.fail(path + " " + key + " at " + cp);
        ++count;
      }
      api[key] = (n) => {
        observed.set(key, 1);
        return actual(n);
      };
    } else if (next[key] instanceof RegExp) {
      for (let i = 0; i <= 0x1100; i++) {
        const point = String.fromCodePoint(
          Math.min(0x10ffff, i * 256 + (i % 251)),
        );
        for (const s of [point, point + "a", "a" + point]) {
          if (next[key].test(s) !== baseline[key].test(s))
            assert.fail(key + " at " + JSON.stringify(s));
          tokens++;
        }
      }
      for (const s of [
        "",
        "ns:tag",
        "-name",
        "svg",
        "π",
        "a\u0301",
        "1 ",
        "  \r",
        "\n",
        "a\n",
        "𐀀:b",
        "1.2",
        "\u{effff}",
        "\u{f0000}",
        "\udc00",
      ]) {
        assert.equal(next[key].test(s), baseline[key].test(s), key + " " + s);
        tokens++;
      }
    }
  }
  require.cache[require.resolve("xmlchars/" + path)].exports = api;
}
const { SaxesParser } = require("saxes");
for (const xmlns of [false, true]) {
  for (const version of ["1.0", "1.1"]) {
    const p = new SaxesParser({ xmlns });
    let names = [],
      content = "";
    p.on("opentag", (tag) => names.push(tag.name));
    p.on("text", (text) => {
      content += text;
    });
    const text =
      '<?xml version="' +
      version +
      '"?><svg xmlns:p="urn:test"><p:𐀀 x="Y">π &amp; &#x1f600;' +
      (version === "1.1" ? "&#x1;" : "") +
      "</p:𐀀></svg>";
    for (let i = 0; i < text.length; i++) p.write(text[i]);
    p.close();
    assert.deepEqual(names, ["svg", "p:𐀀"]);
    assert.equal(content, "π & 😀" + (version === "1.1" ? "\x01" : ""));
  }
}
for (const s of ["<1x/>", "<x>&#x1;</x>", "<a:b:c/>", "<a>\0</a>"])
  assert.throws(() => new SaxesParser({ xmlns: true }).write(s).close());
for (const name of [
  "isS",
  "isChar",
  "isNameStartChar",
  "isNameChar",
  "isNCNameStartChar",
  "isNCNameChar",
])
  assert.ok(observed.has(name), name);
const { JSDOM } = require("jsdom");
const w = new JSDOM("").window;
try {
  const parse = (text) =>
    new w.DOMParser().parseFromString(text, "image/svg+xml");
  const doc = parse(
    '<svg xmlns="http://www.w3.org/2000/svg"><g id="π"><path d="M0 0"/></g></svg>',
  );
  assert.equal(doc.getElementById("π").firstChild.localName, "path");
  assert.equal(
    parse("<svg><1x/></svg>").documentElement.localName,
    "parsererror",
  );
} finally {
  w.close();
}
console.log(
  count,
  "point comparisons,",
  tokens,
  "regex comparisons, incremental saxes and jsdom passed",
);
