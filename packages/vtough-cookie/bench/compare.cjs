"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vtough-cookie",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const url = "https://club.example.org/notes/new";
function jar(lib) {
  const j = new lib.CookieJar(null, { looseMode: true });
  j.setCookieSync("id=1; SameSite=Lax; Path=/", url);
  j.setCookieSync("sid=test; HttpOnly; Path=/", url);
  return j;
}
const tasks = [
  [
    "Create jsdom jar",
    (lib) => () =>
      new lib.CookieJar(null, { looseMode: true }).store.synchronous,
  ],
  [
    "Document write",
    (lib) => {
      const j = jar(lib);
      return () =>
        j.setCookieSync("id=2; Path=/; SameSite=Lax", url, { http: false })
          .value;
    },
  ],
  [
    "Document read",
    (lib) => {
      const j = jar(lib);
      return () => j.getCookieStringSync(url, { http: false });
    },
  ],
  [
    "Shared domain",
    (lib) => {
      const j = jar(lib);
      return () =>
        j.setCookieSync("prefs=on; Domain=example.org; Path=/", url).domain;
    },
  ],
  [
    "HTTP request",
    (lib) => {
      const j = jar(lib);
      return () => j.getCookieStringSync(url);
    },
  ],
  [
    "Snapshot round trip",
    (lib) => {
      const j = jar(lib);
      return () =>
        lib.CookieJar.fromJSON(JSON.stringify(j)).getCookieStringSync(url);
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
      ...[
        "../vtldts/index.cjs",
        "../vtldts/rules.json",
        "../vtldts-core/index.cjs",
      ],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
