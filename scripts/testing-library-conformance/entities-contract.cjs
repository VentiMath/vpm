"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  { buildSync } = require("esbuild"),
  base = require("entities/decode"),
  dir = directory("ventities"),
  v = require(dir),
  names = require(dir + "/names.json");
a.equal(Object.keys(names).length, 2231);
let checks = 0;
function compare(s) {
  for (const key of [
    "decodeHTML",
    "decodeHTMLStrict",
    "decodeHTMLAttribute",
    "decodeXML",
  ]) {
    a.equal(v[key](s), base[key](s), key + " " + s);
    checks++;
  }
}
for (const [name, value] of Object.entries(names)) {
  a.equal(v.decodeHTML("&" + name), value);
  compare("&" + name);
  compare("x &" + name + "=2 &" + name + "q.");
}
for (let i = 0; i < 0x110000; i += i < 256 ? 1 : 127)
  compare("&#" + i + "; &#x" + i.toString(16) + "! &amp;");
function stream(Api, s, mode, split) {
  const log = [],
    errs = {};
  for (const name of [
    "missingSemicolonAfterCharacterReference",
    "absenceOfDigitsInNumericCharacterReference",
    "validateNumericCharacterReference",
  ])
    errs[name] = (...args) => log.push([name, ...args]);
  const d = new Api.HtmlEntityDecoder((cp, n) => log.push([cp, n]), errs);
  d.startEntity(mode);
  let count = d.write("&" + s.slice(0, split), 1);
  if (count < 0 && split < s.length) count = d.write(s.slice(split), 0);
  if (count < 0) count = d.end();
  return [count, log];
}
for (const s of [
  "#",
  "#x;",
  "#x1F680;",
  "#128",
  "#65.",
  "#xD800;",
  "copy=3",
  "notit;",
  "notin;",
  "amp",
  "amp;",
  "acE;",
  "NotEqualTilde;",
  "constructor;",
  "CounterClockwiseContourIntegral;",
]) {
  for (let i = 1; i <= s.length; i++)
    for (const mode of [0, 1, 2])
      a.deepEqual(
        stream(v, s, mode, i),
        stream(base, s, mode, i),
        s + " " + mode,
      );
}
function parser(use) {
  const r = buildSync({
    stdin: {
      resolveDir: __dirname,
      contents: 'module.exports=require("parse5")',
    },
    platform: "node",
    format: "cjs",
    bundle: true,
    write: false,
    metafile: true,
    alias: use
      ? {
          "entities/escape": dir + "/escape.mjs",
          "entities/decode": dir + "/decode.mjs",
        }
      : {},
  });
  if (use)
    for (const sub of ["decode", "escape"])
      a.ok(
        Object.keys(r.metafile.inputs).some((p) =>
          p.endsWith("ventities/" + sub + ".mjs"),
        ),
      );
  const m = { exports: {} };
  new Function("module", "require", r.outputFiles[0].text)(m, require);
  return m.exports;
}
const left = parser(false),
  right = parser(true);
function dom(api, text) {
  const errors = [];
  const tree = api.parseFragment(text, {
    onParseError: (e) => errors.push(e.code),
  });
  return [api.serialize(tree), errors];
}
for (const s of [
  '<b title="x<y &copy=2 &amp; &quot;">a &notin; &NotEqualTilde; &bogus;</b>',
  "<textarea>&lt;&amp; &#0; &#128;</textarea>",
  "<i>&#x; &copy=3 &#65 &gt;</i>",
  "<svg><text>&alpha; &amp; &#x1D504;</text></svg>",
])
  a.deepEqual(dom(right, s), dom(left, s));
console.log(
  "Named references",
  Object.keys(names).length,
  "comparisons",
  checks,
  "and parse5 DOM output and diagnostics passed",
);
