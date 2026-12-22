"use strict";
const a = require("node:assert/strict"),
  { directory } = require("./caller.cjs"),
  get = require("node:module").createRequire(
    __dirname + "/leaves/package.json",
  ),
  ref = get("requires-port"),
  v = require(directory("vrequires-port"));
for (const scheme of [
  "http",
  "https",
  "ws",
  "wss",
  "ftp",
  "file",
  "gopher",
  "smtp",
  "custom",
  "HTTP",
  "",
])
  for (const suffix of ["", ":", "://"])
    for (const port of [
      "",
      0,
      "0",
      "abc",
      "080",
      "80a",
      ...Array.from({ length: 1025 }, (_, i) => i),
      65535,
    ])
      a.equal(v(port, scheme + suffix), ref(port, scheme + suffix));
const run = (api) => {
  const path = get.resolve("url-parse");
  const key = require("node:module")
    .createRequire(path)
    .resolve("requires-port");
  a.equal(key, get.resolve("requires-port"));
  delete require.cache[path];
  require.cache[key].exports = api;
  const caller = get("url-parse");
  return ((Url) =>
    [
      "http://a:80/p",
      "https://a:443/x",
      "wss://a:8090",
      "ftp://a:21",
      "http://[::1]:80/",
    ].map((s) => new Url(s).toString()))(caller);
};
a.deepEqual(run(v), run(ref));
