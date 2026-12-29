"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  vpm = "vjson5",
  upstream = "json5";
const fixture = "../../scripts/pirates-conformance/";
function lookup(name, text, validate) {
  return {
    name,
    make(side) {
      const { parse } = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      return () => parse(text);
    },
    validate,
  };
}
const config =
  "{ // options\n  presets: [['@babel/preset-typescript', {allowNamespaces: true}]], plugins: ['example'], comments:false, }";
const object = {
  presets: [["@babel/preset-typescript", { allowNamespaces: true }]],
  plugins: ["example"],
  comments: false,
};
const large =
  "{overrides:[" +
  Array.from(
    { length: 64 },
    (_, i) =>
      "{test: 'src/tool" + i + ".js', compact: false, sourceMaps: 'both'},",
  ).join("\n") +
  "]}";
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      lookup("Babel config with comments", config, (value) =>
        assert.deepEqual(value, object),
      ),
      lookup("Strict JSON options", JSON.stringify(object), (value) =>
        assert.deepEqual(value, object),
      ),
      lookup("64 file overrides", large, (value) => {
        assert.equal(value.overrides.length, 64);
        assert.equal(value.overrides[63].test, "src/tool63.js");
      }),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
