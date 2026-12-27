"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/sax-conformance/";
const { callers, xmlResult, sdkResult } = require(
  path.resolve(root, dir, "fixture.cjs"),
);
const { manifest, plugin, ordered, sdk } = require(
  path.resolve(root, dir, "samples.cjs"),
);
const upstream = "sax",
  vpm = "vsax";
const platform = sdk(35);
function compare(name, operation) {
  const expected = operation(callers());
  return {
    name,
    make(line) {
      const api = callers(line === upstream ? undefined : require(root));
      return () => operation(api);
    },
    validate(result) {
      assert.deepEqual(result, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      compare("Manifest via xml2js (sax 1.5.0)", (lib) =>
        xmlResult(lib.xml2js, manifest, {}),
      ),
      compare("Ordered plugin via xml2js (sax 1.5.0)", (lib) =>
        xmlResult(lib.xml2js, plugin, ordered),
      ),
      compare("SDK via elementtree (sax 1.1.4)", (lib) =>
        sdkResult(lib.elementtree, platform),
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "samples.cjs",
      dir + "fixture.cjs",
      dir + "package-lock.json",
      "../../scripts/plist-conformance/fixture.cjs",
      "../vsaxes/index.cjs",
      "../vxmlchars/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
