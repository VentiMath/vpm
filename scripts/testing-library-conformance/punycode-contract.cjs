"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/adapters/package.json",
  ),
  ref = get("punycode/"),
  v = require(directory("vpunycode"));
const alphabet = Array.from("abcd-09Üαβπ∆āñß例子カナ🧮🏆");
let seed = 217;
for (let i = 0; i < 4096; i++) {
  let s = "";
  for (let j = 0; j < i % 27; j++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    s += alphabet[seed % alphabet.length];
  }
  const wire = ref.encode(s);
  a.equal(v.encode(s), wire);
  a.equal(v.decode(wire), s);
}
const key = require.resolve("punycode/");
require(key);
function exercise(api) {
  require.cache[key].exports = api;
  delete require.cache[require.resolve("tr46")];
  const t = require("tr46");
  return [
    "BÜCHER.de",
    "xn--bcher-kva.de",
    "例子.测试",
    "xn--z",
    "maße.org",
    "π.math",
    "🚀.test",
  ].map((name) => [t.toASCII(name), t.toUnicode(name)]);
}
let calls = 0;
const count = {};
for (const k of ["encode", "decode"])
  count[k] = (s) => {
    calls++;
    return v[k](s);
  };
a.deepEqual(exercise(count), exercise(ref));
a.ok(calls > 0);
