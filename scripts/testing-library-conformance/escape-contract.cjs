"use strict";
const assert = require("node:assert/strict");
const { directory, bundle } = require("./caller.cjs");
const { JSDOM } = require("jsdom");
const polyfill = require("css.escape");
const prior = globalThis.CSS.escape;
const escape = require(directory("vcss-escape") + "/index.cjs");
assert.equal(globalThis.CSS.escape, prior);
for (let i = 0; i <= 65535; i++) {
  const s = String.fromCharCode(i);
  for (const input of [s, "-" + s + "9", "ᚠ" + s + "1"])
    assert.equal(escape(input), polyfill(input));
}
for (const item of [
  NaN,
  "-",
  "--12",
  "💬\0 :",
  null,
  undefined,
  1e4,
  {},
  false,
])
  assert.equal(escape(item), polyfill(item));
const { window } = new JSDOM(
  '<form><input value="score"><input name="unrelated" value="x"></form>',
);
try {
  const form = window.document.querySelector("form");
  const testForms = (useVpm) => {
    const { toHaveFormValues } = bundle(
      "vcss-escape",
      useVpm,
      "@testing-library/jest-dom/matchers",
    );
    const check = (name, value) =>
      toHaveFormValues.call(
        { equals: require("node:util").isDeepStrictEqual },
        form,
        { [name]: value },
      ).pass;
    return [
      "1-score",
      "-4",
      "grade[0]",
      "a.b",
      'say "hi"',
      String.raw`a\b`,
      "value#1",
      "tw o",
      "姓",
      "a\nb",
      'x"], [name="unrelated',
    ].map((name) => {
      form.elements[0].name = name;
      return [check(name, "score"), check(name, "x")];
    });
  };
  const results = testForms(true);
  assert.deepEqual(results, testForms(false));
  for (const row of results) assert.deepEqual(row, [true, false]);
} finally {
  window.close();
}
console.log("196,608 CSS identifier comparisons and 22 form assertions passed");
