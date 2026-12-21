"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/util-deprecate-conformance";
const control = require("node:module").createRequire(
  path.resolve(root, fixture, "package.json"),
);

function select(line, browser) {
  if (!browser)
    return line === "vpm"
      ? require("vutil-deprecate")
      : control("util-deprecate");
  Object.defineProperty(globalThis, "localStorage", {
    value: Object.create(null),
    configurable: true,
  });
  console.warn = () => {};
  return line === "vpm"
    ? require("vutil-deprecate/browser")
    : control("util-deprecate/browser");
}
const read = (n) => n + 1;
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "util-deprecate",
    vpm: "vpm",
    cases: [
      {
        name: "35 parser registrations",
        make(line) {
          const wrap = select(line, false);
          const warnings = Array.from(
            { length: 35 },
            (_, i) => "deprecated selector " + i,
          );
          return () => warnings.map((message) => wrap(read, message));
        },
        validate(values) {
          assert.equal(values.length, 35);
          assert.ok(values.every((fn) => typeof fn === "function"));
        },
      },
      {
        name: "Browser first call",
        make(line) {
          const wrap = select(line, true);
          return () => wrap(read, "old")(9);
        },
        validate(n) {
          assert.equal(n, 10);
        },
      },
      {
        name: "Browser repeated call",
        make(line) {
          const fn = select(line, true)(read, "old");
          let n = 0;
          fn(0);
          return () => fn(n++ & 31);
        },
        validate(n) {
          assert.ok(n >= 1 && n <= 32);
        },
      },
    ],
    files: [
      "browser.cjs",
      "node.cjs",
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      fixture + "/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
