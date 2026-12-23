"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const api = require("vwhatwg-url");
const { parseURL: read, serializeURL: write, basicURLParse: parse } = api;
test("relative paths, empty delimiters, and isolated mutable records", () => {
  const baseURL = read("https://Example.org:443/problems/42?draft#part");
  for (const [s, want] of [
    ["?", "https://example.org/problems/42?"],
    ["#", "https://example.org/problems/42?draft#"],
    ["../a b?#", "https://example.org/a%20b?#"],
    ["#?", "https://example.org/problems/42?draft#?"],
  ]) {
    const record = read(s, { baseURL });
    assert.equal(write(record), want);
    assert.equal(write(record, true), want.split("#")[0]);
    record.path.push("unrelated");
  }
  assert.equal(write(baseURL), "https://example.org/problems/42?draft#part");
  assert.equal(read("not absolute"), null);
  assert.equal(read("https://[broken/"), null);
});
test("address records, origins, escaped domains and opaque schemes", () => {
  assert.equal(read("http://127.1").host, 2130706433);
  assert.deepEqual(read("https://[::1]").host, [0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(api.serializeHost([1, 0, 0, 2, 0, 0, 3, 4]), "[1::2:0:0:3:4]");
  assert.equal(api.serializeHost(0xffffffff), "255.255.255.255");
  assert.equal(
    write(read("https://bücher.example/a")),
    "https://xn--bcher-kva.example/a",
  );
  assert.equal(
    api.serializeURLOrigin(read("blob:https://example.org/token")),
    "https://example.org",
  );
  assert.equal(api.serializeURLOrigin(read("data:,x")), "null");
  assert.equal(api.hasAnOpaquePath(read("about:blank")), true);
  for (const s of [
    "file:///a",
    "custom:/.//path",
    "custom:/x",
    "about:blank",
    "data:,abc%20def",
    "https://[::]:8443/a/",
  ])
    assert.equal(write(read(s)), s);
});
test("component update uses the supplied record and preserves unrelated components", () => {
  const url = read("https://example.org/a?b#c");
  const set = (key, value) => parse(value, { stateOverride: key, url });
  assert.equal(set("port", "70000"), null);
  assert.equal(set("host", "example.net:8080"), url);
  assert.equal(set("port", "443"), url);
  api.setTheUsername(url, "A B");
  api.setThePassword(url, "a:b");
  url.query = "";
  set("query", "a#1");
  url.fragment = "";
  set("fragment", "two words");
  url.path = [];
  set("path start", "/p q");
  assert.equal(
    write(url),
    "https://A%20B:a%3Ab@example.net/p%20q?a%231#two%20words",
  );
});
test("percent decoding preserves plus signs, malformed escapes and raw bytes", () => {
  const raw = Uint8Array.of(9, 37, 70, 102, 37, 71, 49, 37, 50, 8);
  const decoded = api.percentDecodeBytes(raw.subarray(1, -1));
  assert.deepEqual(Array.from(decoded), [255, 37, 71, 49, 37, 50]);
  assert.equal(raw[1], 37);
  assert.deepEqual(
    Array.from(api.percentDecodeString("π+%2b")),
    [207, 128, 43, 43],
  );
});
test("window installs isolate prototypes and keep search params live", async () => {
  const wrap = require("vwhatwg-url/webidl2js-wrapper"),
    a = {},
    b = {};
  for (const win of [a, b]) {
    wrap.URL.install(win);
    wrap.URLSearchParams.install(win);
  }
  assert.notEqual(a.URL.prototype, b.URL.prototype);
  const address = a.URL.parse("https://example.org/?x=1");
  assert.ok(address instanceof a.URL);
  assert.equal(address instanceof b.URL, false);
  const params = address.searchParams;
  assert.equal(params instanceof a.URLSearchParams, true);
  params.append("q", "a b");
  assert.equal(address.search, "?x=1&q=a+b");
  address.search = "?z=2";
  assert.equal(address.searchParams, params);
  assert.equal(params.get("z"), "2");
  const other = await import("vwhatwg-url");
  assert.equal(other.parseURL, api.parseURL);
});
