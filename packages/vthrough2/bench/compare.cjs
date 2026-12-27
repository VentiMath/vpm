"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const { adb, diagnostics } = require(path.resolve(root, dir, "output.cjs"));
const upstream = "through2",
  vpm = "vthrough2";
function measure(name, records) {
  return {
    name,
    async: true,
    make(line) {
      const transform =
        line === upstream
          ? require(path.resolve(root, dir, "node_modules/through2"))
          : require(root);
      return () =>
        new Promise((resolve, reject) => {
          const seen = [];
          const stream = transform((bytes, encoding, done) => {
            seen.push(bytes.toString());
            done();
          });
          stream.once("error", reject);
          stream.once("finish", () => resolve(seen));
          for (const record of records) stream.write(record);
          stream.end();
        });
    },
    validate(out) {
      assert.deepEqual(out, records);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("ADB install failure", ["Performing Streamed Install", adb[0]]),
      measure("Emulator startup", diagnostics),
      measure(
        "Verbose output, 128 lines",
        Array.from(
          { length: 128 },
          (_, i) => diagnostics[i % diagnostics.length],
        ),
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "output.cjs",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
