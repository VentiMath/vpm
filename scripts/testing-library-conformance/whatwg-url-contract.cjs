"use strict";
const assert = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  { createRequire } = require("node:module");
const dir = directory("vwhatwg-url"),
  local = require(dir),
  id = "whatwg-url";
const controls = [
  require(id),
  createRequire(__dirname + "/url-current/package.json")(id),
];
const examples = new Set([
  "about:blank",
  "file:///tmp/lesson.html",
  "custom:/.//test",
  "blob:https://example.org/17",
  "file://localhost/dir/a",
  "data:text/plain,π?1#x",
  "mailto:a@example.org",
  "https://[::1]:65536",
  "http://[invalid/",
  "https://bad host",
  "relative",
]);
for (const scheme of ["https", "http", "ftp", "ws", "wss"])
  for (const host of [
    "localhost",
    "EXAMPLE.org:80",
    "127.1",
    "127.0.0.1:3000",
    "[2001:db8::1]:443",
    "[::1]",
    "bücher.example",
    "例え.テスト",
    "example.org.",
  ])
    for (const path of [
      "",
      "/",
      "/a%20b/",
      "/x/../p",
      "//images",
      "/f/𝛑",
      "/a/./b/?x=1#item",
      "/?#",
      "/#?",
      "/a#",
      "/a?",
      "/%2e%2e/b",
      "/a?q=a+b&x=שלום",
    ]) {
      examples.add(scheme + "://" + host + path);
    }
function compare(orig, text, base) {
  const x = local.parseURL(
    text,
    base ? { baseURL: local.parseURL(base) } : undefined,
  );
  const y = orig.parseURL(
    text,
    base ? { baseURL: orig.parseURL(base) } : undefined,
  );
  assert.deepEqual(x, y, text);
  if (!x) return;
  for (const key of [
    "serializeURL",
    "serializeURLOrigin",
    "serializePath",
    "hasAnOpaquePath",
    "cannotHaveAUsernamePasswordPort",
  ])
    assert.equal(local[key](x), orig[key](y), key + " " + text);
  assert.equal(local.serializeURL(x, true), orig.serializeURL(y, true), text);
  if (x.host !== null)
    assert.equal(local.serializeHost(x.host), orig.serializeHost(y.host), text);
}
let count = 0;
for (const orig of controls) {
  for (const text of examples) {
    compare(orig, text);
    count++;
  }
  for (const base of [
    "https://example.org/problems/42?q=a#top",
    "http://localhost:3000/",
    "file:///tmp/test/path",
    "about:blank",
  ])
    for (const text of [
      "",
      "/",
      "?",
      "#",
      "?q=#",
      "../a",
      "./b?x",
      "/tools/notes",
      "//example.org/a",
      "//[::1]",
      "https://example.com:443/p#top",
    ]) {
      compare(orig, text, base);
      count++;
    }
  for (const [part, value] of [
    ["port", "65535"],
    ["port", "bad"],
    ["port", "65536"],
    ["host", "[::1]:8080"],
    ["host", "example.org"],
    ["hostname", "bücher.example"],
    ["hostname", "invalid:2000"],
    ["scheme start", "https:"],
    ["path start", "/café/a b"],
    ["path start", "a?b#c"],
    ["query", "q=π#raw"],
    ["fragment", "raw # x"],
  ]) {
    function run(lib) {
      const url = lib.parseURL(
        "http://example.org:3000/archive/index.html?x#y",
      );
      if (part === "path start") url.path = [];
      if (part === "query" || part === "fragment") url[part] = "";
      const res = lib.basicURLParse(value, { url, stateOverride: part });
      return [res === url, res === null, url];
    }
    assert.deepEqual(run(local), run(orig), part + " " + value);
  }
  for (const text of ["%", "a%2b+", "%X%61%f", "π/سلام", "%C3%A9", "%ff%00"])
    assert.deepEqual(
      [...local.percentDecodeString(text)],
      [...orig.percentDecodeString(text)],
    );
}
// Substitute both the records and the window constructors before jsdom loads.
require.cache[require.resolve(id)].exports = local;
const wrapper = id + "/webidl2js-wrapper";
require(wrapper);
let installed = 0;
const adapter = require(dir + "/webidl2js-wrapper.cjs");
require.cache[require.resolve(wrapper)].exports = Object.fromEntries(
  Object.entries(adapter).map(([key, api]) => [
    key,
    {
      install(...args) {
        installed++;
        api.install(...args);
      },
    },
  ]),
);
const { window: w } = new (require("jsdom").JSDOM)(
  '<base href="/lessons/"><a href="one">Open</a>',
  { url: "https://example.org/site?q=1" },
);
try {
  assert.equal(installed, 2);
  assert.equal(w.location.origin, "https://example.org");
  const a = w.document.querySelector("a");
  assert.equal(a.href, "https://example.org/lessons/one");
  a.pathname = "/lesson summary";
  a.hash = "#section 2";
  a.search = "?q=π";
  a.hostname = "bücher.example";
  a.port = "8080";
  assert.equal(
    a.href,
    "https://xn--bcher-kva.example:8080/lesson%20summary?q=%CF%80#section%202",
  );
  w.history.pushState({ page: 2 }, "", "/contest?page=2#top");
  assert.equal(w.location.href, "https://example.org/contest?page=2#top");
  assert.equal(new w.URL(w.location.href).searchParams.get("page"), "2");
  assert.equal(w.document.baseURI, "https://example.org/lessons/");
} finally {
  w.close();
}
console.log(
  count,
  "URL records against both controls, component changes, byte escapes and jsdom window, links and history passed",
);
