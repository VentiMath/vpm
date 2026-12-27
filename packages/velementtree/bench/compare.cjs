"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/sax-conformance/";
const { fields } = require(path.resolve(root, dir, "metadata.cjs"));
const { sdk } = require(path.resolve(root, dir, "samples.cjs"));
const upstream = "elementtree",
  vpm = "velementtree",
  control = require(path.resolve(root, dir, "node_modules/elementtree"));
const platform = sdk(35);
const tools =
  '<repository><localPackage path="build-tools;36.0.0"><type-details/><revision><major>36</major><minor>0</minor><micro>0</micro></revision><display-name>Android SDK Build-Tools 36</display-name></localPackage></repository>';
function compare(name, source, reuse = false) {
  const expected = fields(control.parse(source));
  return {
    name,
    make(line) {
      const api = line === upstream ? control : require(root);
      if (reuse) {
        const tree = api.parse(source);
        return () => fields(tree);
      }
      return () => fields(api.parse(source));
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
      compare("Platform XML and SDK fields", platform),
      compare("Build tools without API level", tools),
      compare("Repeat lookups on a parsed tree", platform, true),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "metadata.cjs",
      dir + "samples.cjs",
      dir + "package-lock.json",
      "../vsax/index.cjs",
      "../vsaxes/index.cjs",
      "../vxmlchars/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
