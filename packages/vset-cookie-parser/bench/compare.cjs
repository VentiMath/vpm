"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "set-cookie-parser",
  vpm = "vset-cookie-parser";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Single response cookie",
    make(line) {
      const f = load(line);
      return () => f.splitCookiesString("theme=dark; Path=/");
    },
    validate(x) {
      assert.deepEqual(x, ["theme=dark; Path=/"]);
    },
  },
  {
    name: "Combined with expiry",
    make(line) {
      const f = load(line);
      const s = "a=1; Expires=Wed, 21 Oct 2015 07:28:00 GMT";
      return () => f.splitCookiesString(s + ", lang=en; Path=/");
    },
    validate(x) {
      assert.deepEqual(x, [
        "a=1; Expires=Wed, 21 Oct 2015 07:28:00 GMT",
        "lang=en; Path=/",
      ]);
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
