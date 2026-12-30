"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vtiptap-extension-typography");
function rules(options = {}, rtl = false) {
  const ext = api.Typography.configure(options);
  return ext.config.addInputRules.call({
    options: ext.options,
    editor: { options: { textDirection: rtl ? "rtl" : "ltr" } },
  });
}
function first(text, list = rules()) {
  return list.find((r) => r.find.test(text))?.find.exec(text);
}
test("all default settings have public, independent factories", () => {
  assert.equal(api.Typography, api.default);
  assert.equal(rules().length, 22);
  for (const name of Object.keys(api.default.options)) {
    const a = api[name](),
      b = api[name]("custom");
    assert.notEqual(a, b);
    assert.equal(rules({ [name]: false }).length, 21);
  }
  assert.equal(first("--", rules({ emDash: false })), undefined);
  assert.equal(first("--")[0], "--");
});
test("contextual quotes preserve the surrounding character", () => {
  for (const c of ["", " ", "“", "(", "[", "{", "<", "\t"])
    assert.equal(first(c + "'")[1], "'");
  for (const c of ["a", "]", "π", "2", ")"])
    assert.equal(first(c + "'")[1], undefined);
});
test("fractions wait for whitespace while a signed power matches immediately", () => {
  for (const sample of [
    "1/2",
    "x1/2 ",
    "11/2 ",
    "1/20 ",
    "a/2 ",
    "3/40 ",
    "2/4 ",
  ])
    assert.equal(first(sample), undefined);
  for (const n of ["1/2", "1/4", "3/4"])
    assert.equal(first("then " + n + "\t")[1], n);
  assert.equal(first("x^3")[0], "^3");
  assert.equal(first("10^-2"), undefined);
});
test("only lowercase x between numbers is replaced, even after long digit runs", () => {
  const n = "8".repeat(20000);
  const list = rules();
  assert.equal(first(n + " y 8", list), undefined);
  assert.equal(first(n + " x 8", list)[1], "x");
  for (const x of ["3x", "x3", "3X4", "3  x 4", "ox9"])
    assert.equal(first(x, list), undefined);
});
