"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/adapters/";
const upstream = "headers-polyfill",
  vpm = "vheaders-polyfill";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Multipart type",
    make(line) {
      const f = load(line);
      const s =
        'Content-Disposition: form-data; name="body"\r\nContent-Type: text/plain';
      return () => f.stringToHeaders(s).get("content-type");
    },
    validate(x) {
      assert.deepEqual(x, "text/plain");
    },
  },
  {
    name: "Cookie pairs",
    make(line) {
      const f = load(line);
      const h = new Headers({ "set-cookie": "a=1; Path=/, b=2" });
      return () => f.Headers.prototype.getSetCookie.call(h);
    },
    validate(x) {
      assert.deepEqual(x, ["a=1; Path=/", "b=2"]);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "../vset-cookie-parser/index.cjs",
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
