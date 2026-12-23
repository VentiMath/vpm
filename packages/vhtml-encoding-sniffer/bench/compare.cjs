"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vhtml-encoding-sniffer",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = require("node:module").createRequire(
    root + "/" + fixture + "encoding-current/package.json",
  )(upstream),
  candidate = require("../index.cjs");
const samples = [
  [
    "Document default",
    Buffer.from("<!DOCTYPE html><html><body></body></html>"),
  ],
  [
    "HTTP label",
    Buffer.from("<p>مرحبا"),
    { transportLayerEncodingLabel: "UTF-8" },
  ],
  ["UTF-16 BOM", Buffer.from("\ufeff<p>☀", "utf16le")],
  [
    "Meta charset",
    Buffer.from('<!doctype html><head><meta charset="utf-8"></head>'),
  ],
  [
    "Legacy pragma",
    Buffer.from(
      '<meta content="text/html; charset=windows-1251" http-equiv="Content-Type">',
    ),
  ],
  [
    "Comment then charset",
    Buffer.from(
      "<!--" + "<meta charset=gbk>".repeat(39) + '--><meta charset="utf-8">',
    ),
  ],
  [
    "XML fallback",
    Buffer.from('<?xml version="1.0" encoding="windows-1251"?><page />'),
  ],
  [
    "No signature in 1 KiB",
    Buffer.from("A page with no declaration. ".repeat(96)),
  ],
];
const tasks = samples.map(([title, source, opts]) => [
  title,
  (fn) => () => fn(source, opts),
]);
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
      fixture + "encoding-current/package-lock.json",
      "../vexodus-bytes/index.cjs",
      "../vexodus-bytes/labels.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
