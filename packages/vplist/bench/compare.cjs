"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/plist-conformance/";
const { info, debug } = require(path.resolve(root, dir, "records.cjs"));
const upstream = "plist",
  vpm = "vplist";
const control = require(path.resolve(root, dir, "node_modules/plist"));
const input = control.build(info),
  expected = control.build(debug);
const payload = { Data: Buffer.from(input), Request: "Sample", Version: 3 };
const message = control.build(payload);
function compare(name, operation, reference) {
  return {
    name,
    make(line) {
      const lib = line === upstream ? control : require(root);
      return () => operation(lib);
    },
    validate(output) {
      assert.deepEqual(output, reference);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      compare("Read application Info.plist", (lib) => lib.parse(input), info),
      compare(
        "Write application Info.plist",
        (lib) => lib.build(debug),
        expected,
      ),
      compare(
        "Add debug key and serialize",
        (lib) => {
          const file = lib.parse(input);
          file.CAPACITOR_DEBUG = "$(CAPACITOR_DEBUG)";
          return lib.build(file);
        },
        expected,
      ),
      compare("Read XML device payload", (lib) => lib.parse(message), payload),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "records.cjs",
      dir + "package-lock.json",
      "../vxmldom/index.cjs",
      "../vxmlbuilder/index.cjs",
      "../vsaxes/index.cjs",
      "../vxmlchars/index.cjs",
      "../vxmlchars/ed5.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
