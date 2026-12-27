"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/sax-conformance/";
const { manifest, plugin, ordered } = require(
  path.resolve(root, dir, "samples.cjs"),
);
const { xmlResult } = require(path.resolve(root, dir, "fixture.cjs"));
const upstream = "xml2js",
  vpm = "vxml2js",
  control = require(path.resolve(root, dir, "node_modules/xml2js"));
const config = xmlResult(control, plugin, {}).plugin;
function compare(name, action) {
  const expected = action(control);
  return {
    name,
    make(line) {
      const api = line === upstream ? control : require(root);
      return () => action(api);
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
      compare("Android manifest", (api) => xmlResult(api, manifest, {})),
      compare("Ordered plugin tree", (api) => xmlResult(api, plugin, ordered)),
      compare("Headless plugin XML", (api) =>
        new api.Builder({
          headless: true,
          explicitRoot: false,
          rootName: "config-file",
        }).buildObject(config),
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "fixture.cjs",
      dir + "samples.cjs",
      dir + "package-lock.json",
      "../vsax/index.cjs",
      "../vsaxes/index.cjs",
      "../vxmlbuilder/index.cjs",
      "../vxmlchars/index.cjs",
      "../vxmlchars/ed5.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
