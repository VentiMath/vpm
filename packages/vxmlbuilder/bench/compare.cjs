"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/plist-conformance/";
const { classic } = require(path.resolve(root, dir, "fixture.cjs"));
const { debug, extra } = require(path.resolve(root, dir, "records.cjs"));
const upstream = "xmlbuilder",
  vpm = "vxmlbuilder";
function write(name, record, digest) {
  return {
    name,
    make(line) {
      const build = classic(
        "build",
        line === upstream ? {} : { xmlbuilder: require(root) },
      );
      return () => build(record);
    },
    validate(output) {
      assert.equal(createHash("sha256").update(output).digest("hex"), digest);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      write(
        "Bundle metadata",
        { CFBundleIdentifier: "$(PRODUCT_BUNDLE_IDENTIFIER)", Debug: true },
        "8d7991a5df61325fc8b1e59c9d07a7fd277d21eef8c34a58479cd7d1ed2ff821",
      ),
      write(
        "Application Info.plist with debug key",
        debug,
        "4bfb40cd50f2b27bb65084c7672f9c62af1f4f5230d02aeefc8fc27e2a1dc53b",
      ),
      write(
        "Nested settings array",
        extra,
        "77407f3f53b3e13be2ab8b47534abb65911fe8ee3eb252660e1466308140044f",
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "fixture.cjs",
      dir + "records.cjs",
      dir + "package-lock.json",
      "../vxmlchars/index.cjs",
      "../vxmlchars/ed5.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
