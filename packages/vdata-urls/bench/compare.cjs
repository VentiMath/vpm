"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vdata-urls",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = require("node:module").createRequire(
    root + "/" + fixture + "url-current/package.json",
  )(upstream),
  candidate = require("../index.cjs");
const record = require("vwhatwg-url").parseURL(
  "data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%202%202%22%3E%3C/svg%3E#sample",
);
const inline =
  "data:image/png;base64," + Buffer.alloc(4096, 0x23).toString("base64");
const tasks = [
  ["Short text", (lib) => () => lib("data:,notes").body],
  [
    "Escaped formula",
    (lib) => () =>
      lib("data:text/plain;charset=UTF-8,%CE%B1%20%2B%20%CE%B2?x#end").body,
  ],
  ["SVG from record", (lib) => () => lib.fromURLRecord(record).body],
  ["Image bytes (4 KiB)", (lib) => () => lib(inline).body.length],
  [
    "Media type",
    (lib) => () => String(lib("data:;charset=utf-8,hello").mimeType),
  ],
  ["Reject bad padding", (lib) => () => lib("data:;base64,QQ=") === null],
];
const cases = tasks.map(([name, fn]) => {
  const expected = fn(reference)();
  assert.ok(expected);
  return {
    name,
    make(line) {
      return fn(line === upstream ? reference : candidate);
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
      fixture + "url-current/package-lock.json",
      "../vwhatwg-url/index.cjs",
      "../vwhatwg-mimetype/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
