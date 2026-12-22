"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const xml = require("vxmlchars/xml/1.0/ed5"),
  eleven = require("vxmlchars/xml/1.1/ed2"),
  ns = require("vxmlchars/xmlns/1.0/ed3");
test("CJS and ESM subpaths share each grammar", async () => {
  assert.equal((await import("vxmlchars")).XML_1_0.ED5, xml);
  assert.equal((await import("vxmlchars/xml/1.0/ed5")).isS, xml.isS);
  assert.equal((await import("vxmlchars/xml/1.1/ed2")).default, eleven);
  assert.equal(
    (await import("vxmlchars/xmlns/1.0/ed3")).NC_NAME_RE,
    ns.NC_NAME_RE,
  );
});
test("XML versions differ on references to control characters", () => {
  for (const cp of [1, 8, 11, 12, 14, 31]) {
    assert.equal(xml.isChar(cp), false);
    assert.equal(eleven.isChar(cp), true);
    assert.equal(eleven.isRestrictedChar(cp), true);
    assert.equal(eleven.isCharAndNotRestricted(cp), false);
  }
  assert.equal(eleven.isCharAndNotRestricted(0x85), true);
  assert.equal(eleven.isCharAndNotRestricted(0x86), false);
  assert.deepEqual(xml.S_LIST, [32, 10, 13, 9]);
  assert.ok(xml.S_RE.test(" \r\n\t"));
  assert.equal(xml.S_RE.test("\u00a0"), false);
});
test("whole names distinguish colons from namespace local names", () => {
  for (const text of [
    "math",
    "π",
    "x-1",
    "á",
    "𐀀",
    "a\u00b7b",
    "_a",
    "a\u2040",
  ]) {
    assert.ok(xml.NAME_RE.test(text));
    assert.ok(ns.NC_NAME_RE.test(text));
  }
  assert.ok(xml.NAME_RE.test("xlink:href"));
  assert.equal(ns.NC_NAME_RE.test("xlink:href"), false);
  assert.ok(xml.NMTOKEN_RE.test("1.2"));
  for (const text of ["", "1x", "-x", "\u0301", "\ud800", "\u{f0000}", "a\n"])
    assert.equal(xml.NAME_RE.test(text), false);
});
test("predicates reject invalid points without truncation", () => {
  for (const mod of [xml, eleven, ns])
    for (const [key, fn] of Object.entries(mod))
      if (key.startsWith("is")) {
        for (const point of [
          -1,
          0,
          65.25,
          0xd800,
          0xdfff,
          0xfffe,
          0xffff,
          0x110000,
          Infinity,
          NaN,
          "65",
        ])
          assert.equal(fn(point), false, key);
      }
  assert.equal(xml.isNameStartChar(0xeffff), true);
  assert.equal(xml.isNameChar(0xf0000), false);
  assert.equal(eleven.isChar(0x10ffff), true);
});
