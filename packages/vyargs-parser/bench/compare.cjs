"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/terminal-layout-conformance/args/";
const control = require("node:module").createRequire(
  path.resolve(root, fixture, "package.json"),
);
const upstream = "yargs-parser",
  vpm = "vyargs-parser";
const configuration = { "parse-positional-numbers": false, "populate--": true };
const common = {
  boolean: ["version", "help"],
  alias: {},
  default: {},
  key: { version: true, help: true },
  configuration,
};
const worker = {
  ...common,
  boolean: [...common.boolean, "save"],
  string: ["publicDir", "cwd"],
  normalize: ["publicDir", "cwd"],
  key: { ...common.key, publicDir: true, save: true, cwd: true },
};
const cases = [
  [
    "Discover command",
    common,
    ["init", "public", "--save"],
    { _: ["init", "public"], save: true },
  ],
  [
    "Parse worker options",
    worker,
    ["init", "public", "--cwd=./x/../site", "--save"],
    { _: ["init", "public"], cwd: "site", save: true },
  ],
  [
    "Decline and preserve literal tail",
    worker,
    ["init", "assets", "--no-save", "--", "123"],
    { _: ["init", "assets"], save: false, "--": ["123"] },
  ],
].map(([name, options, argv, expected]) => ({
  name,
  make(line) {
    const parse = line === upstream ? control(upstream) : require(root);
    return () => parse.detailed(argv, options);
  },
  validate(d) {
    assert.deepEqual(d.argv, expected);
    assert.equal(d.error, null);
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
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
