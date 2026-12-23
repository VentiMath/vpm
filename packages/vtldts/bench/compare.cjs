"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vtldts",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const options = { allowPrivateDomains: true, allowIcannDomains: true };
const tasks = [
  [
    "Plain cookie host",
    (lib) => () => lib.getDomain("notes.example.org", options),
  ],
  [
    "Multi-label registry",
    (lib) => () => lib.getDomain("events.example.co.uk", options),
  ],
  [
    "Private host",
    (lib) => () => lib.getDomain("notes.math.github.io", options),
  ],
  [
    "Wildcard exception",
    (lib) => () => lib.getDomain("notes.city.kawasaki.jp", options),
  ],
  [
    "International host",
    (lib) => () => lib.getDomain("notes.例子.中国", options),
  ],
  [
    "Reject public suffix",
    (lib) => () => lib.getDomain("github.io", options) === null,
  ],
  [
    "Local address",
    (lib) => () => lib.getDomain("127.0.0.1", options) === null,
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
      "../vtldts-core/index.cjs",
      "rules.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
