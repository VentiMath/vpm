"use strict";
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { directory } = require("./caller.cjs");
const dataFrom = createRequire(require.resolve("data-urls"));
const M = require(directory("vwhatwg-mimetype"));
const controls = [
  require("whatwg-mimetype"),
  dataFrom("whatwg-mimetype").MIMEType,
];
let total = 0;
function snapshot(C, input) {
  const m = C.parse(input);
  if (!m) return null;
  return [
    m.type,
    m.subtype,
    m.essence,
    String(m),
    m.isHTML(),
    m.isXML(),
    m.isJavaScript(),
    m.isJavaScript({ prohibitParameters: true }),
    [...m.parameters],
  ];
}
function compare(text) {
  const got = snapshot(M, text);
  for (const C of controls) {
    assert.deepEqual(got, snapshot(C, text), JSON.stringify(text));
    total++;
  }
}
for (const type of ["application", "text", "image", "a", "audio", "model"])
  for (const subtype of [
    "javascript",
    "javascript1.1",
    "javascript1.5",
    "javascript1.6",
    "jscript",
    "livescript",
    "x-javascript",
    "ecmascript",
    "x-ecmascript",
    "xml",
    "xhtml+xml",
    "svg+xml",
    "html",
    "plain",
    "json",
    "gif",
    "png",
    "css",
    "pdf",
    "octet-stream",
  ]) {
    compare(type + "/" + subtype);
    compare(type + "/" + subtype.toUpperCase() + " ;Charset=utf-8");
  }
for (let i = 0; i < 512; i++) {
  const ch = String.fromCharCode(i);
  for (const text of [
    ch + "/x",
    "a/" + ch,
    "t/a;" + ch + "=1",
    "x/y;a=" + ch + ";p=q",
    'a/b;x="' + ch + '";q=3',
  ])
    compare(text);
}
const parts = [
  "",
  ";",
  "a",
  "Z",
  "A=x",
  " x=A ",
  "  ",
  "text/plain",
  '"',
  '\\"',
  "a=",
  ";a=x",
  ";a=y",
  ";A=",
  "=",
  "\n",
  "\t",
  "é",
  "π",
  "\0",
  "\u007f",
  "\\",
  "\\;",
  '";"',
  ';X="',
  "1",
];
let seed = 91;
for (let i = 0; i < 12000; i++) {
  let input = "text/html;";
  for (let j = 0; j < 9; j++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    input += parts[seed % parts.length];
  }
  compare(input);
}
for (const C of controls) {
  const sample = new C("image/Png;A=3"),
    ours = new M("image/Png;A=3");
  for (const o of [sample, ours]) {
    o.type = "TeXt";
    o.subtype = "pLaIn";
    o.parameters.set("B", "");
    o.parameters.set("Name", 'x\\"a');
    o.parameters.delete("a");
  }
  assert.deepEqual([...ours.parameters], [...sample.parameters]);
  assert.equal(String(ours), String(sample));
}
// Substitute at the two resolution sites before loading either caller.
const seen = [];
class Observed extends M {
  constructor(input) {
    super(input);
    seen.push(this.essence);
  }
}
Observed.MIMEType = Observed;
for (const r of [require, dataFrom])
  require.cache[r.resolve("whatwg-mimetype")].exports = Observed;
const { JSDOM } = require("jsdom");
const parseURL = require("data-urls");
for (const contentType of [
  "text/html",
  "application/xhtml+xml",
  "image/svg+xml",
]) {
  const w = new JSDOM("<root/>", {
    contentType: contentType + ";charset=utf-8",
  }).window;
  try {
    assert.equal(w.document.contentType, contentType);
  } finally {
    w.close();
  }
}
assert.throws(() => new JSDOM("", { contentType: "image/png" }), RangeError);
for (const [url, type] of [
  ["data:,Hello", "text/plain;charset=US-ASCII"],
  ["data:image/png;base64,iVBORw==", "image/png"],
  [
    "data:image/svg+xml;charset=UTF-8,%3Csvg/%3E",
    "image/svg+xml;charset=UTF-8",
  ],
  ["data:invalid,hello", "text/plain;charset=US-ASCII"],
]) {
  const parsed = parseURL(url);
  assert.ok(parsed.mimeType instanceof M);
  assert.equal(String(parsed.mimeType), type);
}
assert.ok(
  seen.includes("application/xhtml+xml") && seen.includes("text/plain"),
);
console.log(
  total,
  "comparisons against 4.0.0 and 5.0.0 plus",
  seen.length,
  "jsdom and data URL calls",
);
