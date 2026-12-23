"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  sniff = require("vhtml-encoding-sniffer");
const read = (s, opts) => sniff(Buffer.from(s), opts);
test("BOM overrides transport, which overrides markup and then the fallback", () => {
  const opts = {
      transportLayerEncodingLabel: "ascii",
      defaultEncoding: "UTF-8",
    },
    tag = "<meta charset=gbk>";
  assert.equal(read("\ufeff" + tag, opts), "UTF-8");
  assert.equal(read(tag, opts), "windows-1252");
  assert.equal(
    read(tag, { ...opts, transportLayerEncodingLabel: "invalid" }),
    "GBK",
  );
  assert.equal(read("<p>π</p>", { defaultEncoding: "UTF-8" }), "UTF-8");
  assert.equal(read(""), "windows-1252");
  assert.equal(
    read(tag, { transportLayerEncodingLabel: "UTF-16" }),
    "UTF-16LE",
  );
});
test("declarations ignore comments, quoted decoys and duplicate attributes", () => {
  const prefix =
    '<!--<meta charset=gbk>--><div title="> <meta charset=utf-8>"></div>';
  assert.equal(
    read(prefix + "<meTa/CHARSET='windows-1251' charset=gbk>"),
    "windows-1251",
  );
  assert.equal(read(prefix + '<metadata charset="utf-8">'), "windows-1252");
  assert.equal(read("<meta charset=not-real><meta charset=utf8>"), "UTF-8");
  assert.equal(read("<meta charset='UTF-16be'>"), "UTF-8");
  assert.equal(read("<meta charset=x-user-defined>"), "windows-1252");
});
test("old content attributes require a matching pragma in either order", () => {
  const ct = "CONTENT=\"text/html; CHARSET = 'utf-8'\"",
    eq = "HTTP-EQUIV='content-TYPE'";
  for (const attrs of [ct + " " + eq, eq + " " + ct])
    assert.equal(read("<meta " + attrs + ">"), "UTF-8");
  assert.equal(read("<meta " + ct + ">"), "windows-1252");
  assert.equal(read("<meta " + eq + " " + ct + " charset=gbk>"), "GBK");
});
test("only the first 1024 bytes in the supplied view count", () => {
  const tag = '<meta charset="utf8">';
  const bytes = Buffer.from("\ufeff" + "é".repeat(505) + " " + tag);
  assert.equal(sniff(bytes.subarray(3)), "windows-1252");
  assert.equal(sniff(bytes.subarray(0, 0)), "windows-1252");
  assert.equal(read(tag.padStart(1024)), "UTF-8");
  assert.equal(read(tag.padStart(1025)), "windows-1252");
  assert.equal(read("a".repeat(1024) + tag), "windows-1252");
  assert.throws(() => sniff(new Uint16Array(10)), TypeError);
});
test("XML signatures and initial encoding declarations, without overriding HTML meta", async () => {
  const esm = (await import("vhtml-encoding-sniffer")).default;
  assert.equal(esm(Buffer.from("<?xml", "utf16le")), "UTF-16LE");
  assert.equal(esm(Uint8Array.of(0, 60, 0, 63, 0, 120)), "UTF-16BE");
  const xml = '<?xml version="1.0" encoding="windows-1251"?>';
  assert.equal(read(xml), "windows-1251");
  assert.equal(read(xml + "<meta charset=utf-8>"), "UTF-8");
  assert.equal(read(" " + xml), "windows-1252");
  assert.equal(read('<?xml encoding="utf-16"?>'), "UTF-8");
});
