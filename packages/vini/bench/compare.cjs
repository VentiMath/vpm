"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const { index, config } = require(path.resolve(root, dir, "settings.cjs"));
const upstream = "ini",
  vpm = "vini",
  control = require(path.resolve(root, dir, "node_modules/ini"));
const indexText = control.encode(index),
  settings = control.encode(config);
function compare(name, fn) {
  const expected = fn(control);
  return {
    name,
    make(line) {
      const api = line === upstream ? control : require(root);
      return () => fn(api);
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      compare("Read AVD index", (lib) => lib.decode(indexText)),
      compare("Read 139 device settings", (lib) => lib.decode(settings)),
      compare("Write 139 device settings", (lib) => lib.encode(config)),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "settings.cjs",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
