"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MagicString: M,
  SourceMap,
  MagicStringError,
} = require("vmagic-string");
test("ESM and CommonJS share the editor and map constructors", async () => {
  const api = await import("vmagic-string");
  assert.equal(api.default, M);
  assert.equal(api.MagicString, M);
  assert.equal(api.SourceMap, SourceMap);
  assert.equal(api.MagicStringError, MagicStringError);
});
test("absent and identity edits preserve the input and skip change detection", () => {
  for (const source of ["", ".button { color: red; }", "one".repeat(60000)]) {
    const s = new M(source);
    assert.equal(s.replaceAll("xxx", "xxx1").replaceAll("one", "one"), s);
    assert.equal(s.hasChanged(), false);
    assert.equal(s.toString(), source);
    assert.throws(() => {
      s.original = "changed";
    }, TypeError);
  }
});
test("literal replacement keeps the original search domain and expands string tokens", () => {
  const s = new M("aaXb");
  assert.equal(s.replaceAll("X", "$$-$&-$`-$'").toString(), "aa$-X-aa-bb");
  assert.equal(s.replace("X", "X!").toString(), "aaX!b");
  assert.equal(new M("aaaaa").replaceAll("aa", "abc").toString(), "abcabca");
  assert.equal(new M("xx").replace("x", "X").toString(), "Xx");
});
test("edits merge in source order with original offsets after a render", () => {
  const s = new M("x12x34x").overwrite(4, 6, "four");
  assert.equal(s.toString(), "x12xfourx");
  assert.equal(s.replaceAll("x", "!").remove(1, 3).toString(), "!!four!");
  assert.equal(s.hasChanged(), true);
  assert.equal(s.overwrite(4, 6, "").toString(), "!!!");
  const restored = new M("a").overwrite(0, 1, "b");
  assert.equal(restored.hasChanged(), true);
  assert.equal(restored.overwrite(0, 1, "a").hasChanged(), false);
});
test("an overlap rejects the entire batch even with an earlier valid edit", () => {
  const s = new M("ab..ab").overwrite(3, 5, "+");
  const before = s.generateMap().toString();
  assert.throws(() => s.replaceAll("ab", "-"), MagicStringError);
  assert.equal(s.toString(), "ab.+b");
  assert.equal(s.generateMap().toString(), before);
});
test("joining a CR to an LF merges only the generated line break", () => {
  const s = new M("a\rX\nb").remove(2, 3);
  assert.equal(s.toString(), "a\r\nb");
  assert.deepEqual(s.generateDecodedMap({ hires: true }).mappings, [
    [[0, 0, 0, 0]],
    [[0, 0, 2, 0]],
  ]);
});
test("UTF-16 columns and multiline edits trace back to their source", () => {
  const s = new M("a😀Xb").replace("X", "ab\ncd");
  assert.deepEqual(s.generateDecodedMap({ hires: true }).mappings, [
    [
      [0, 0, 0, 0],
      [1, 0, 0, 1],
      [2, 0, 0, 2],
      [3, 0, 0, 3],
    ],
    [
      [0, 0, 0, 3],
      [2, 0, 0, 4],
    ],
  ]);
});
test("map encoding, relative paths, source content and data URLs", () => {
  const s = new M("ab;\nγ");
  const map = s.generateMap({
    file: "app/dist/u.css",
    source: "app/src/main.css",
    includeContent: true,
    hires: "boundary",
  });
  assert.ok(map instanceof SourceMap);
  assert.deepEqual(JSON.parse(map.toString()), {
    version: 3,
    file: "u.css",
    sources: ["../src/main.css"],
    sourcesContent: ["ab;\nγ"],
    names: [],
    mappings: "AAAA,EAAE;AACF",
  });
  assert.equal(
    Buffer.from(map.toUrl().split(",")[1], "base64").toString(),
    map.toString(),
  );
  assert.equal(s.generateMap().sourcesContent, undefined);
});
test("invalid ranges and unsupported replacements fail before mutation", () => {
  assert.throws(() => new M(null), TypeError);
  const s = new M("abc");
  for (const args of [
    [0, 0],
    [1, 0],
    [-1, 2],
    [0, 4],
    [0, 2.5],
  ])
    assert.throws(() => s.remove(...args), RangeError);
  assert.throws(() => s.replaceAll("", ""), MagicStringError);
  assert.throws(() => s.replaceAll(/x/g, ""), TypeError);
  assert.throws(() => s.replace("a", () => ""), TypeError);
  assert.throws(() => s.generateMap({ hires: "words" }), MagicStringError);
  assert.equal(s.toString(), "abc");
});
