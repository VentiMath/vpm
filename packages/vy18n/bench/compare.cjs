"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/terminal-layout-conformance/args/";
const control = require("node:module").createRequire(
  path.resolve(root, dir, "package.json"),
);
const directory = path.join(path.dirname(control.resolve("yargs")), "locales");
const upstream = "y18n",
  vpm = "vy18n";
const options = { directory, updateFiles: false, locale: "fr_CA" };
const key = "Not enough non-option arguments: got %s, need at least %s";
const scenarios = [
  [
    "Fresh language fallback",
    (factory) => () => factory(options).__("Show help"),
  ],
  [
    "Cached worker help labels",
    (factory) => {
      const { __ } = factory(options);
      return () =>
        __("Options:") +
        __("Show version number") +
        __("boolean") +
        __("Show help") +
        __("Examples:");
    },
  ],
  [
    "Formatted command error",
    (factory) => {
      const { __n } = factory(options);
      return () => __n(key, key, 0, "0", "1");
    },
  ],
  [
    "Switch cached languages",
    (factory) => {
      const m = factory(options);
      return () => {
        m.setLocale("de");
        const first = m.__("Show help");
        m.setLocale("fr_CA");
        return first + m.__("Show help");
      };
    },
  ],
];
const cases = scenarios.map(([name, build]) => ({
  name,
  make(line) {
    return build(line === upstream ? control(upstream) : require(root));
  },
  validate(value) {
    assert.equal(value, build(control(upstream))());
    assert.ok(value.length);
  },
}));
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
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
