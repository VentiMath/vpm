"use strict";
const assert = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  { createRequire } = require("node:module");
const id = "html-encoding-sniffer",
  candidate = require(directory("vhtml-encoding-sniffer")),
  installed = require(id),
  current = createRequire(__dirname + "/encoding-current/package.json")(id);
let count = 0;
function equal(data, options) {
  if (typeof data === "string") data = Buffer.from(data);
  const expected = current(data, options);
  assert.equal(
    candidate(data, options),
    expected,
    data.subarray(0, 100).toString(),
  );
  assert.equal(installed(data, options), expected);
  count++;
}
for (const encoding of [
  "gbk",
  "uTf-8",
  "windows-1251",
  "x-user-defined",
  "ISO-8859-1",
  "utf-16",
  "bad-encoding",
  "Shift_JIS",
]) {
  for (const prefix of [
    "",
    "<!-- <meta charset=gbk> -->",
    '<div title="<meta charset=gbk>">',
    "<metadata charset=utf8>",
    "<p>文字</p>",
  ]) {
    for (const attrs of [
      "charset=" + encoding,
      "charset = '" + encoding + "'",
      'CHARSET="' + encoding + '" charset=utf-8',
      'http-equiv=content-type content="text/html; Charset=' + encoding + '"',
      "content=\"text/html; charset='" +
        encoding +
        "'\" HTTP-EQUIV=CONTENT-TYPE",
      'content="text/html; charset=' + encoding + '"',
    ]) {
      for (const transportLayerEncodingLabel of [
        undefined,
        "bogus",
        "utf-16le",
        "utf-8",
      ]) {
        const html =
          prefix + "<MeTa\t" + attrs + "><meta charset=windows-1250>";
        equal(html, { transportLayerEncodingLabel });
        equal("\ufeff" + html, { transportLayerEncodingLabel });
      }
    }
  }
}
for (const label of ["utf8", "latin1", "windows-1251", "bogus"])
  for (const defaultEncoding of ["UTF-8", "windows-1252"])
    equal("plain text", {
      transportLayerEncodingLabel: label,
      defaultEncoding,
    });
for (const start of [980, 990, 1000, 1010, 1024])
  equal(" ".repeat(start) + "<meta charset=gbk>");
for (const bytes of [
  Buffer.from('<?xml encoding="utf-8"?>'),
  Buffer.from("<?xml", "utf16le"),
  Buffer.from([0, 60, 0, 63, 0, 120]),
  Buffer.from('<meta charset="utf8"'),
]) {
  assert.equal(candidate(bytes), current(bytes));
  assert.notEqual(candidate(bytes), installed(bytes));
}
const attrs = [
  "charset=utf8",
  "charset=xx",
  'content="charset=utf8"',
  "charset=gbk",
  "http-equiv=content-type",
  'content="text/html; Charset=gbk"',
];
let generated = 0;
for (const prefix of [
  "<meta ",
  "<meta/",
  "<MeTa\f",
  "<meta//",
  "<metA\u000b",
  '<?xml encoding="utf-8"?><meta ',
])
  for (const first of attrs)
    for (const gap of [" ", " / ", "/", "  ", "\t"])
      for (const second of attrs)
        for (const end of [">", "/>", " >", " x >", ""]) {
          const data = Buffer.from(prefix + first + gap + second + end);
          assert.equal(candidate(data), current(data), data.toString());
          generated++;
        }
assert.equal(generated, 5400);
const byteModule = require(directory("vexodus-bytes"));
const key = "@exodus/bytes/encoding.js";
require(key);
require.cache[require.resolve(key)].exports = byteModule;
let calls = 0;
require.cache[require.resolve(id)].exports = (...args) => {
  calls++;
  return candidate(...args);
};
const { JSDOM } = require("jsdom");
for (const [input, options, text] of [
  [
    Buffer.concat([
      Buffer.from('<meta charset="windows-1252"><p>'),
      Buffer.from([128, 32, 99, 97, 102, 233]),
    ]),
    {},
    "€ café",
  ],
  [
    Buffer.from('<meta charset="latin1"><p>𝛑 שלום'),
    { contentType: "text/html; charset=UTF-8" },
    "𝛑 שלום",
  ],
  [
    Buffer.from("\ufeff<p>日本", "utf16le"),
    { contentType: "text/html; charset=ascii" },
    "日本",
  ],
  [Buffer.from('<meta charset="utf8"><p>سؤال'), {}, "سؤال"],
]) {
  const w = new JSDOM(input, options).window;
  try {
    assert.equal(w.document.querySelector("p").textContent, text);
  } finally {
    w.close();
  }
}
assert.equal(calls, 4);
console.log(
  count,
  "shared HTML inputs, 5400 additional current-version cases, four current-version changes and four jsdom byte documents passed",
);
