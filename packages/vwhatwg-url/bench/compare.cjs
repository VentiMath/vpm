"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vwhatwg-url",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = require("node:module").createRequire(
    root + "/" + fixture + "url-current/package.json",
  )(upstream),
  candidate = require("../index.cjs");
const origin = "http://localhost:3000/apps/contests?sort=date#active",
  q = "/archive/problem/42?show=π#part",
  full = "https://ventimath.org/lessons/first?q=2026#notes";
const tasks = [
  ["Test window", (s) => () => s.parseURL(origin)],
  [
    "Relative problem link",
    (s) => {
      const baseURL = s.parseURL(origin);
      return () => s.parseURL(q, { baseURL });
    },
  ],
  [
    "Internationalized host",
    (s) => () => s.parseURL("https://bücher.example/π"),
  ],
  [
    "Serialize link",
    (s) => {
      const url = s.parseURL(full);
      return () => s.serializeURL(url);
    },
  ],
  [
    "Serialize origin",
    (s) => {
      const url = s.parseURL(origin);
      return () => s.serializeURLOrigin(url);
    },
  ],
  [
    "IPv6 link",
    (s) => () => s.serializeURL(s.parseURL("http://[2001:db8::1]:8080/notes")),
  ],
  [
    "Decode URL bytes",
    (s) => () => s.percentDecodeString("page%201%20%C3%A9%20%CF%80"),
  ],
  [
    "Search parameters",
    (s) => () => new s.URL(origin).searchParams.get("sort"),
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
      fixture + "url-current/package-lock.json",
      "webidl2js-wrapper.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
