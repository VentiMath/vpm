"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  TextDecoder,
  TextEncoder,
  legacyHookDecode,
} = require("vexodus-bytes/encoding.js");
const {
  getBOMEncoding,
  labelToName,
  normalizeEncoding,
} = require("vexodus-bytes/encoding-lite.js");
test("labels honor ASCII whitespace and preserve the preferred spelling", () => {
  for (const [label, name] of [
    ["\n\tUnIcOdE\f", "UTF-16LE"],
    [" latin1\r", "windows-1252"],
    ["MS_Kanji", "Shift_JIS"],
    ["x-user-defined", "x-user-defined"],
    ["csiso2022kr", "replacement"],
    ["gb2312", "GBK"],
    ["ISO-8859-8-I", "ISO-8859-8-I"],
  ]) {
    assert.equal(labelToName(label), name);
    assert.equal(normalizeEncoding(label), name.toLowerCase());
  }
  for (const label of [
    "",
    "__proto__",
    "toString",
    "utf_8",
    "utf8\v",
    "\u00a0utf8",
    "GBK",
    "a" + " ".repeat(20000) + "b",
  ])
    assert.equal(labelToName(label), null);
});
test("signature detection is restricted to the view and outranks a supplied label", () => {
  for (const [mark, name, payload] of [
    [[0xef, 0xbb, 0xbf], "utf-8", [65]],
    [[0xfe, 0xff], "utf-16be", [0, 65]],
    [[255, 254], "utf-16le", [65, 0]],
  ]) {
    const data = new Uint8Array([0xff, 0xfe, ...mark, ...payload, 0]);
    const view = new DataView(data.buffer, 2, mark.length + payload.length);
    assert.equal(getBOMEncoding(view), name);
    assert.equal(getBOMEncoding(view.buffer), "utf-16le");
    assert.equal(legacyHookDecode(view, "bogus"), "A");
    assert.equal(getBOMEncoding(data.subarray(2, 1 + mark.length)), null);
    assert.equal(
      legacyHookDecode(new Uint8Array([...mark, ...mark, ...payload])),
      "\uFEFFA",
    );
  }
  assert.throws(() => getBOMEncoding([0xfe, 0xff]), TypeError);
  assert.throws(
    () => legacyHookDecode(new Uint8Array(), "bad-label"),
    RangeError,
  );
});
test("replacement and windows decoding are not ISO byte casts", () => {
  const input = Uint8Array.of(0x80, 0x91, 0xe9);
  assert.equal(legacyHookDecode(input, "ascii"), "€‘é");
  assert.equal(legacyHookDecode(input, "replacement"), "\uFFFD");
  assert.equal(legacyHookDecode(new Uint8Array(), "replacement"), "");
  assert.equal(
    legacyHookDecode(Uint8Array.of(0x61, 0x80, 0xff), "x-user-defined"),
    "a\uF780\uF7FF",
  );
  assert.throws(() => new TextDecoder("replacement"), RangeError);
});
test("split supplementary characters cannot leak between readers", () => {
  const a = new TextDecoder(),
    b = new TextDecoder("utf8", { fatal: true });
  const str = "𐤀עברית + π",
    src = new TextEncoder().encode(str);
  assert.equal(a.decode(src.subarray(0, 3), { stream: true }), "");
  assert.equal(legacyHookDecode(src), str);
  assert.equal(b.decode(src), str);
  assert.equal(a.decode(src.subarray(3)), str);
  assert.throws(() => b.decode(Uint8Array.of(0xf0)), TypeError);
  assert.equal(b.decode(Uint8Array.of(65)), "A");
  const target = new Uint8Array(3);
  assert.deepEqual(new TextEncoder().encodeInto("𝕡", target), {
    read: 0,
    written: 0,
  });
});
test("the package entry points and ESM namespace agree", async () => {
  const data = Uint8Array.of(0xef, 0xbb, 0xbf, 0x61);
  const esm = await import("vexodus-bytes/encoding-lite.js");
  assert.equal(esm.TextDecoder, TextDecoder);
  assert.equal(
    new TextDecoder("utf8", { ignoreBOM: true }).decode(data),
    "\ufeffa",
  );
  assert.equal(esm.legacyHookDecode(data), "a");
  assert.equal(require("vexodus-bytes").getBOMEncoding, getBOMEncoding);
});
