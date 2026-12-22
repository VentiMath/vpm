"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vxml-name-validator");
const { name, qname } = api;
test("both module formats expose the same functions", async () => {
  const esm = await import("vxml-name-validator");
  assert.equal(esm.default, api);
  assert.equal(esm.name, name);
  assert.equal(esm.qname, qname);
});
test("XML Names and namespace-aware QNames have different colon rules", () => {
  for (const word of [
    ":",
    "::",
    ":local",
    "v:",
    "v:a:b",
    "ns:2",
    "a:-tag",
    "a:\u0301",
  ]) {
    assert.equal(name(word), true, word);
    assert.equal(qname(word), false, word);
  }
  for (const word of [
    "viewBox",
    "data-direction",
    "aria-checked",
    "_",
    "xml:lang",
    "m:mi",
    "π:𐀀",
    "a\u0300",
    "a\u203F",
    "a·1",
    "z.0",
  ]) {
    assert.equal(name(word), true, word);
    assert.equal(qname(word), true, word);
  }
});
test("strict boundaries, no normalization and no lone surrogate halves", () => {
  for (const word of [
    "",
    "0x",
    "-x",
    "\u0300x",
    "·",
    "x ",
    "x\n",
    "a\0b",
    "a\u037e",
    "👁\ud800",
    "\udc00",
    "\ufdd0",
    "a\u{F0000}",
    "v:\uffff",
  ]) {
    assert.equal(name(word), false, word);
    assert.equal(qname(word), false, word);
  }
  for (const word of ["𐀀", "\u{effff}", "𝔭:β", "🐈\u{10000}", "a\u200C"]) {
    assert.equal(name(word), true);
    assert.equal(qname(word), true);
  }
});
test("string conversion is observable once and uses a string hint", () => {
  for (const f of [name, qname]) {
    let calls = 0;
    assert.equal(
      f({
        [Symbol.toPrimitive](hint) {
          assert.equal(hint, "string");
          calls++;
          return "svg:g";
        },
      }),
      true,
    );
    assert.equal(calls, 1);
    assert.throws(() => f(Symbol("x")), TypeError);
    assert.equal(f(null), true);
    assert.equal(f(2), false);
  }
});
test("long inputs only split on a valid separator", () => {
  const big = "x".repeat(120000);
  assert.equal(qname(big + ":" + big), true);
  assert.equal(qname(big + ":" + big + ":"), false);
  assert.equal(name(big + "!"), false);
});
