"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/plist-conformance/";
const { classic } = require(path.resolve(root, dir, "fixture.cjs"));
const { info, extra } = require(path.resolve(root, dir, "records.cjs"));
const upstream = "@xmldom/xmldom",
  vpm = "vxmldom";
function read(name, record) {
  return {
    name,
    make(line) {
      const parse = classic(
        "parse",
        line === upstream ? {} : { [upstream]: require(root) },
      );
      const xml = classic("build")(record);
      return () => parse(xml);
    },
    validate(output) {
      assert.deepEqual(output, record);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      read("Bundle metadata", {
        CFBundleIdentifier: "$(PRODUCT_BUNDLE_IDENTIFIER)",
        Debug: true,
      }),
      read("Application Info.plist shape", info),
      read("Nested settings array", extra),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "fixture.cjs",
      dir + "records.cjs",
      dir + "package-lock.json",
      "../vsaxes/index.cjs",
      "../vxmlchars/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
