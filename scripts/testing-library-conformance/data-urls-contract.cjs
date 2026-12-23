"use strict";
const assert = require("node:assert/strict"),
  { directory } = require("./caller.cjs");
const parse = require(directory("vdata-urls")),
  url = require(directory("vwhatwg-url"));
const id = "data-urls",
  controls = [
    require(id),
    require("node:module").createRequire(
      __dirname + "/url-current/package.json",
    )(id),
  ];
const snapshot = (item) =>
  item && [String(item.mimeType), Array.from(item.body)];
const cases = new Set([
  "data:",
  "data:,",
  "foo:xx",
  "about:blank",
  "http://a/,x",
  "data:%2C#x",
  "data:text/plain?x,y#z",
  "data:;BASE64,YQ==#ab",
]);
for (const type of [
  "",
  "text/plain",
  "application/JSON",
  "text/html;charset=UTF-8",
  "invalid",
  ";charset=utf-8",
  "image/svg+xml;foo=%2C",
  " TEXT/PLAIN ; a=2 ",
  'text/plain;charset="utf-8"',
  "image/png",
])
  for (const suffix of [
    "",
    ";base64",
    "; BASE64",
    ";baSe64 ",
    ";base=64",
    ";nobase64",
  ])
    for (const data of [
      "",
      "ä+%20",
      "%F0%9D%90%80",
      "%",
      "%00%ff",
      "a%2Cb,c#d",
      "q?a=3#b",
      "%23%25",
      "Q",
      "QQ",
      "QQ=",
      "QQ==",
      "QQ===",
      "Q%09Q%0A%3D%3D",
      "QS-_",
      "xyz+",
      "aA%2F%2B",
      "aA%0B==",
      "AAAA==",
      "AA%80",
      "///",
      "_",
      "=B=",
    ])
      cases.add("data:" + type + suffix + "," + data);
let checks = 0;
for (const input of cases) {
  const seen = snapshot(parse(input)),
    record = url.parseURL(input);
  if (record)
    assert.deepEqual(snapshot(parse.fromURLRecord(record)), seen, input);
  for (const control of controls) {
    assert.deepEqual(seen, snapshot(control(input)), input);
    checks++;
  }
}
let direct = 0,
  records = 0;
require.cache[require.resolve(id)].exports = Object.assign(
  (value) => {
    direct++;
    return parse(value);
  },
  {
    fromURLRecord: (record) => {
      records++;
      return parse.fromURLRecord(record);
    },
  },
);
require("whatwg-url");
require.cache[require.resolve("whatwg-url")].exports = url;
async function callers() {
  const { JSDOM, ResourceLoader } = require("jsdom");
  const bytes = await new ResourceLoader().fetch(
    "data:image/png;base64,iVBORw0KGgo=",
  );
  assert.deepEqual(Array.from(bytes), [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(records > 0);
  const { window: w } = new JSDOM("", { url: "https://example.org/" });
  try {
    const response = await new Promise((resolve, reject) => {
      const request = new w.XMLHttpRequest();
      request.open(
        "GET",
        "data:text/plain;charset=UTF-8,%CE%B1%20%2B%20%CE%B2#end",
      );
      request.responseType = "arraybuffer";
      request.onload = () => resolve(request.response);
      request.onerror = () => reject(new Error("jsdom inline request failed"));
      request.send();
    });
    assert.equal(Buffer.from(response).toString(), "α + β");
    assert.ok(direct > 0);
  } finally {
    w.close();
  }
  console.log(checks, "data URL comparisons, jsdom image fetch and XHR passed");
}
callers().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
