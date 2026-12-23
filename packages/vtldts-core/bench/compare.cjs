"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vtldts-core",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");

function suffix(host, opts, out) {
  out.isPrivate = opts.allowPrivateDomains && host.endsWith(".github.io");
  out.isIcann = !out.isPrivate;
  out.publicSuffix = out.isPrivate
    ? "github.io"
    : host.slice(host.lastIndexOf(".") + 1);
}
const options = { allowPrivateDomains: true, allowIcannDomains: true };
const parse = (s, f) => (lib) => {
  const out = lib.getEmptyResult();
  return () => {
    lib.resetResult(out);
    return lib.parseImpl(s, f, suffix, options, out);
  };
};
const tasks = [
  ["Cookie host", parse("notes.example.org", 3)],
  ["Private domain", parse("math.group.github.io", 3)],
  ["Full URL", parse("https://A.B.example.org:443/notes?view=1", 5)],
  ["Local address", parse("127.0.0.1", 3)],
  ["Invalid label", parse("bad..example.org", 3)],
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
      "index.mjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
