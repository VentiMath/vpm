"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { optimizer, reference } = require("./optimizer.cjs");
const candidate = require(
  process.env.VPM_LEAF_INSTALL
    ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules/vmagic-string")
    : path.resolve(__dirname, "../../../packages/vmagic-string"),
);
const { decode } = require("@jridgewell/sourcemap-codec");
const prefix = "@media not (",
  fixed = "@media not all and (";
let traces = 0;
function compare(input, find, replacement) {
  const a = new reference.default(input).replaceAll(find, replacement);
  const b = new candidate.default(input).replaceAll(find, replacement);
  assert.equal(b.toString(), a.toString());
  assert.equal(b.hasChanged(), a.hasChanged());
  for (const hires of [true, false, "boundary"]) {
    const opts = { source: "original", hires, includeContent: true };
    const x = a.generateMap(opts),
      y = b.generateMap(opts);
    assert.equal(y.toString(), x.toString());
    assert.equal(y.toUrl(), x.toUrl());
    assert.deepEqual(b.generateDecodedMap(opts).mappings, decode(x.mappings));
    traces++;
  }
}
const alphabet = [
  "button",
  " ",
  "_",
  "9",
  "é",
  "𝓐",
  "\r\n",
  "\n",
  "\u2028",
  "{}",
  "--v",
  "가",
  "\t",
  "π",
  "\r",
  ".",
  "!!",
  "🧮",
];
let seed = 512;
function pick(list) {
  seed = (Math.imul(seed, 48271) + 17) >>> 0;
  return list[seed % list.length];
}
for (let i = 0; i < 240; i++) {
  const chunks = [];
  for (let j = 0; j < 18; j++)
    chunks.push(j % 5 === 2 ? prefix : pick(alphabet));
  compare(
    chunks.join(""),
    prefix,
    [fixed, "", prefix, "a\nreflow", "$&stack", "$$", "λ", "x\r\ny"][i % 8],
  );
}
for (const txt of [
  "",
  "a{}",
  "x".repeat(5000),
  "\n",
  "X",
  "XxX",
  "X\r\nX",
  "XX",
])
  compare(txt, "X", "zz");
const calls = { replace: 0, changed: 0, map: 0 };
class Traced extends candidate.MagicString {
  replaceAll(...args) {
    assert.deepEqual(args, [prefix, fixed]);
    calls.replace++;
    return super.replaceAll(...args);
  }
  hasChanged() {
    const changed = super.hasChanged();
    if (changed) calls.changed++;
    return changed;
  }
  generateMap(opts) {
    assert.equal(opts.hires, "boundary");
    assert.equal(opts.source, "original");
    calls.map++;
    return super.generateMap(opts);
  }
}
const test = optimizer({ ...candidate, default: Traced, MagicString: Traced });
const control = optimizer(reference);
let batches = 0;
for (const css of [
  ".text-secondary { color: var(--mui-palette-text-secondary); }",
  "@media not (color) { .dark .outline { border: 1px solid black; } }",
  "@media not (hover) { .cursor { display: none; } }\n@media not (color) { .btn { margin: 1rem; } }",
  "@layer utilities { .math { padding-inline:1rem; color:var(--accent) } }",
  "@media (min-width: 30rem) { .x { font-size: 2rem; } }",
  ".equation::after { content: 'π³'; }\n@media not (color) { a { color: red; } }",
]) {
  const input = new reference.default(css)
    .generateMap({
      file: "input.css",
      source: "entry.css",
      includeContent: true,
      hires: true,
    })
    .toString();
  for (const map of [undefined, input])
    for (const minify of [true, false]) {
      const options = { file: "input.css", map, minify };
      const before = control(css, options),
        after = test(css, options);
      assert.equal(after.code, before.code);
      assert.equal(after.map, before.map);
      if (map) assert.ok(JSON.parse(after.map).sources.includes("entry.css"));
      batches++;
    }
}
assert.equal(calls.replace, batches);
assert.ok(calls.changed > 0 && calls.changed < batches / 2);
assert.equal(calls.map, calls.changed);
console.log(
  traces,
  "map comparisons and",
  batches,
  "Tailwind optimizations match.",
  calls.map,
  "composed maps after rewriting.",
);
