"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const parse = require("vdata-urls"),
  { parseURL } = require("vwhatwg-url");
test("defaults, quoted charset and invalid media type", () => {
  assert.equal(String(parse("data:,").mimeType), "text/plain;charset=US-ASCII");
  assert.equal(
    String(parse("data:invalid,").mimeType),
    "text/plain;charset=US-ASCII",
  );
  assert.equal(
    String(parse('data:;charset="UTF-8",').mimeType),
    "text/plain;charset=UTF-8",
  );
  assert.equal(
    parse("data:text/html;x=abc,test").mimeType.parameters.get("x"),
    "abc",
  );
});
test("payload is bytes, independently of charset and fragment", () => {
  const result = parse("DATA:text/plain;charset=ascii,π%2C%ff%00%xx+?2#end");
  assert.deepEqual(
    result.body,
    new Uint8Array([207, 128, 44, 255, 0, 37, 120, 120, 43, 63, 50]),
  );
});
test("only a literal comma separates the media type and payload", () => {
  for (const value of [
    "relative",
    "file:///path,abc",
    "https://x.test/,data:,",
    "data:%2Cvalue",
    "data:;base64",
  ])
    assert.equal(parse(value), null);
  assert.equal(Buffer.from(parse("data:,1,2").body).toString(), "1,2");
});
test("base64 validates ASCII, padding and remainder before decoding", () => {
  for (const text of ["YQ", "YQ==", "YQ%3d=", " Y %09Q%0C%0D=="])
    assert.deepEqual([...parse("data:; BaSE64," + text).body], [97]);
  assert.equal(parse("data:;base64,").body.length, 0);
  for (const text of [
    "Y",
    "YQ=",
    "YQ===",
    "YQ%ff",
    "YQ==ZZ",
    "YQ-_",
    "YQé",
    "Y=Q=",
    "YQ%0B==",
  ])
    assert.equal(parse("data:;base64," + text), null);
});
test("repeated parsing never mutates its record or aliases a previous result", async () => {
  const mod = await import("vdata-urls");
  assert.equal(mod.default, parse);
  const url = Object.freeze(parseURL("data:image/png;BASE64,iVBORw==#view"));
  const result = mod.fromURLRecord(url);
  result.body[0] = 0;
  assert.deepEqual([...parse.fromURLRecord(url).body], [137, 80, 78, 71]);
  assert.equal(url.fragment, "view");
});
