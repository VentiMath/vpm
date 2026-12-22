"use strict";
const assert = require("node:assert/strict"),
  { directory } = require("./caller.cjs");
const app = require("node:module").createRequire(
  __dirname + "/css-app/package.json",
)("@csstools/css-tokenizer");
const current = require("@csstools/css-tokenizer"),
  v = require(directory("vcsstools-css-tokenizer"));
// Construct combinations from grammar fragments, including invalid boundaries.
const pieces = [
  "x",
  "?",
  "+",
  "-",
  "\\",
  "\r",
  "\n",
  "\u0000",
  "\ud800",
  "🧮",
  "é",
  "//",
  "\\0 ",
  "\\da",
  "rgb(",
  "var(",
  "e-3",
  ".4",
  "(",
  ")",
  "-",
  '"',
  "'",
  "url(",
  "\\31 ",
  "1",
  "!",
  " ",
  "]",
  "[",
  "\f",
  "11",
  "/**/",
  "\\0",
  "0",
  "\t",
  "--",
  "%",
  "0xa",
  "*",
  "#",
  "u+",
  "-->",
  ":",
  "@",
];
let seed = 52579;
function next(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed % n;
}
let unicodeDifferences = 0;
for (let k = 0; k < 35000; k++) {
  const css = Array.from(
    { length: 1 + next(16) },
    () => pieces[next(pieces.length)],
  ).join("");
  const input = { css, unicodeRangesAllowed: k % 2 === 1 };
  const actual = v.tokenize(input);
  assert.deepEqual(actual, current.tokenize(input), JSON.stringify(css));
  const legacy = app.tokenize(input);
  if (!require("node:util").isDeepStrictEqual(actual, legacy)) {
    // 4.0.0 mishandles supplementary characters. Require a match with
    // the current tokenizer above and verify a BMP control in the same context.
    assert.ok(css.includes("🧮"), JSON.stringify(css));
    unicodeDifferences++;
    const bmp = { ...input, css: css.replaceAll("🧮", "語") };
    assert.deepEqual(v.tokenize(bmp), app.tokenize(bmp));
  }
  assert.equal(v.stringify(...actual), css);
}
assert.equal(unicodeDifferences, 1722);
assert.equal(app.tokenize({ css: '"🧮"' })[0][4].value, "🧮�");
assert.equal(v.tokenize({ css: '"🧮"' })[0][4].value, "🧮");
for (const id of Object.keys(current))
  assert.equal(typeof v[id], typeof current[id], id);
const examples = [
  "",
  "@media (prefers-color-scheme: dark) { a:hover { color: #12a; }}",
  'url("a") url(x) 1e-2px',
  "<!--/**/ --> U+1F600-1FFFF",
  '1 +2 -3% --a @x;#-1 "hi"',
  "url(x\\)y)",
  "/*",
  '"unterminated',
  'url("bad\n',
  "url(x(",
  "\\",
  '"a\\\r\nb"',
  "\\0 ",
  "a\\",
  "url(a\\\n)",
];
for (const css of examples) {
  const errors = [];
  function read(api) {
    const problems = [],
      input = { css, unicodeRangesAllowed: true },
      stream = api.tokenizer(input, {
        onParseError(e) {
          problems.push([e.message, e.sourceStart, e.sourceEnd]);
        },
      });
    const items = [];
    while (!stream.endOfFile()) items.push(stream.nextToken());
    items.push(stream.nextToken());
    errors.push(problems);
    return items;
  }
  const x = read(v),
    control = read(current);
  assert.deepEqual(x, control);
  assert.deepEqual(errors[0], errors[1]);
  for (const item of x) {
    for (const predicate of Object.keys(current).filter((k) =>
      k.startsWith("isToken"),
    ))
      assert.equal(v[predicate](item), current[predicate](item), predicate);
    assert.deepEqual(v.mirrorVariant(item), current.mirrorVariant(item));
  }
}
for (const control of [current, app]) {
  const [dimension] = control.tokenize({ css: "2px" });
  control.mutateUnit(dimension, "E5");
  assert.equal(control.tokenize({ css: dimension[1] })[0][4].value, 200000);
}
console.log(
  "35,000 CSS inputs per version including 1,722 Unicode corrections vs 4.0.0, stream errors, guards, mirrors and edited dimension regression passed",
);
require("./css-style-caller.cjs")("tokens");
