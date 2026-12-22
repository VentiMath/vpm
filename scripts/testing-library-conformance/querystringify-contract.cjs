"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("querystringify"),
  v = require(directory("vquerystringify"));
const terms = [
  "q=x+y",
  "q=z",
  "n=%E2%88%91",
  "broken=%ZZ",
  "__proto__=4",
  "toString=x",
  "empty",
  "x==2",
  "k=A#B",
  "",
  "=e",
  "a=%20",
  "foo%2Bbar=b",
];
for (const x of terms)
  for (const y of terms)
    for (const z of terms) {
      const s = "?" + [x, y, z].join("&");
      a.deepEqual(v.parse(s), ref.parse(s), s);
    }
for (const prefix of [false, true, "", "#", "?"])
  for (const val of [
    null,
    undefined,
    NaN,
    0,
    false,
    [],
    ["a", "b"],
    "é &x",
    Infinity,
  ])
    a.equal(v.stringify({ a: val }, prefix), ref.stringify({ a: val }, prefix));
const run = (api) => {
  const path = get.resolve("url-parse");
  const key = require("node:module")
    .createRequire(path)
    .resolve("querystringify");
  a.equal(key, get.resolve("querystringify"));
  delete require.cache[path];
  require.cache[key].exports = api;
  const caller = get("url-parse");
  return ((Url) =>
    ["https://x/?foo=1&foo=2&q=%2B", "http://a/?bad=%zz&b=c+d"].map((s) => {
      const obj = new Url(s, true);
      return [obj.query, obj.toString()];
    }))(caller);
};
a.deepEqual(run(v), run(ref));
