"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/babel-plugin-utils-conformance/";
const dir = path.resolve(root, fixture);
const { plugins } = require(path.join(dir, "plugins.cjs"));
const babel = require(path.join(dir, "node_modules/@babel/core"));
function factory(name, entry) {
  return {
    name,
    make(side) {
      const lib =
        side === "vbabel-helper-plugin-utils"
          ? require(root)
          : require(path.join(dir, "node_modules/@babel/helper-plugin-utils"));
      let host;
      babel.transformSync("const n = 1", {
        babelrc: false,
        configFile: false,
        [entry === "preset" ? "presets" : "plugins"]: [
          (api) => {
            host = api;
            return {};
          },
        ],
      });
      const call = plugins(lib)[entry],
        opts = {};
      return () => call(host, opts, ".");
    },
    validate(value) {
      if (entry === "preset") assert(Array.isArray(value.overrides));
      else
        assert.match(value.name, entry === "self" ? /jsx-self/ : /typescript/);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "@babel/helper-plugin-utils",
    vpm: "vbabel-helper-plugin-utils",
    cases: [
      factory("React JSX self", "self"),
      factory("TypeScript syntax", "syntax"),
      factory("TypeScript transform", "ts"),
      factory("TypeScript preset", "preset"),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "plugins.cjs",
      fixture + "package-lock.json",
      "../../scripts/native-run-conformance/fixture.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
