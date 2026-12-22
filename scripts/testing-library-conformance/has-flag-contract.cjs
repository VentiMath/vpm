"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/../debug-conformance/package.json",
  ),
  ref = get("has-flag"),
  v = require(directory("vhas-flag"));
const flags = [
  "no-color",
  "no-colors",
  "color=false",
  "color=never",
  "color",
  "colors",
  "color=true",
  "color=always",
  "color=16m",
  "color=full",
  "color=truecolor",
  "color=256",
  "c",
  "-c",
  "--color",
];
const words = ["--", "-c", "--other", ...flags.map((f) => "--" + f)];
for (const f of flags)
  for (const x of words)
    for (const y of words) {
      const args = ["node", "sass", x, y];
      a.equal(v(f, args), ref(f, args));
    }
const file = get.resolve("supports-color");
const id = require("node:module").createRequire(file).resolve("has-flag");
a.equal(id, get.resolve("has-flag"));
const original = process.argv;
let used = 0;
function observe(api, flag) {
  delete require.cache[file];
  require.cache[id].exports = (...args) => {
    used++;
    return api(...args);
  };
  process.argv = ["node", "sass", "--" + flag];
  const color = get("supports-color");
  return [color.stdout, color.stderr, color.supportsColor({ isTTY: true })];
}
try {
  for (const flag of flags) a.deepEqual(observe(v, flag), observe(ref, flag));
  a.ok(used > 0);
} finally {
  process.argv = original;
}
