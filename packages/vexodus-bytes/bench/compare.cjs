"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vexodus-bytes",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream + "/encoding.js"),
  candidate = require("../index.cjs");
const utf8 = Buffer.from("<section>ملاحظات π 𐤀</section>".repeat(70)),
  utf16 = Buffer.from("\ufeffπ 進度".repeat(20), "utf16le"),
  latin = Buffer.from([128, 32, 97, 233]);
const tasks = [
  [
    "UTF-8 document labels",
    (a) => {
      const inputs = ["utf8", "UTF-8", "unicode-1-1-utf-8", "utf-8"];
      let cursor = 0;
      return () => a.labelToName(inputs[cursor++ & 3]);
    },
  ],
  ["Whitespace and case", (a) => () => a.labelToName("  WiNDoWS-1252\r")],
  [
    "BOM at view offset",
    (a) => {
      const input = new Uint8Array([1, 239, 187, 191, 65]).subarray(1);
      return () => a.getBOMEncoding(input);
    },
  ],
  ["UTF-8 markup", (a) => () => a.legacyHookDecode(utf8, "UTF-8")],
  ["UTF-16 file", (a) => () => a.legacyHookDecode(utf16, "UTF-8")],
  [
    "Legacy punctuation",
    (a) => () => a.legacyHookDecode(latin, "windows-1252"),
  ],
  [
    "Split text",
    (a) => {
      const d = new a.TextDecoder(),
        left = utf8.subarray(0, 10),
        right = utf8.subarray(10);
      return () => d.decode(left, { stream: true }) + d.decode(right);
    },
  ],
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
      "labels.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
