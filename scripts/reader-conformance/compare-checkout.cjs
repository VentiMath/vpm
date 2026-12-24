"use strict";
const assert = require("node:assert/strict"),
  ref = require("./controls.cjs"),
  prism = require("../../packages/vprismjs");
const { samples, dynamic } = require("./samples.cjs")(...process.argv.slice(2));
const exact = {},
  different = {};
for (const [lang, text] of samples) {
  const actual = prism.highlight(text, prism.languages[lang], lang);
  const roundTrip = actual
    .replace(/<\/?span\b[^>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&amp;", "&");
  assert.ok(roundTrip === text, "source must round trip");
  const count =
    actual === ref.highlight(text, ref.languages[lang], lang)
      ? exact
      : different;
  count[lang] = (count[lang] ?? 0) + 1;
}
console.log({ samples: samples.length, dynamic, exact, different });
