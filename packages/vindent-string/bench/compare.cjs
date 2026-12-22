"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "indent-string",
  vpm = "vindent-string";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");

const short = "Grade: 8\nScore: 9 / 10";
const long = Array.from(
  { length: 32 },
  (_, i) => "  <button>\n    Problem " + i + "\n  </button>\n",
).join("\n");
const cases = [
  {
    name: "Two-line expected value",
    make(line) {
      const fn = load(line);
      return () => fn(short, 2);
    },
    validate(s) {
      assert.equal(s, "  Grade: 8\n  Score: 9 / 10");
    },
  },
  {
    name: "Multiline element diagnostic",
    make(line) {
      const fn = load(line);
      return () => fn(long, 2);
    },
    validate(s) {
      assert.equal(
        s,
        long
          .split("\n")
          .map((s) => (s ? "  " + s : s))
          .join("\n"),
      );
    },
  },
  {
    name: "Redent matcher value",
    make(line) {
      const fn = control("./caller.cjs").bundle(vpm, line === vpm, "redent");
      return () => fn("    Expected\n      Final score\n\n    Actual", 2);
    },
    validate(s) {
      assert.equal(s, "  Expected\n    Final score\n\n  Actual");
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
      fixture + "caller.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
