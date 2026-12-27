"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const upstream = "buffer-crc32",
  vpm = "vbuffer-crc32";
const installed = require(path.resolve(root, dir, "node_modules/buffer-crc32"));
function measure(name, value, mode = "unsigned") {
  const expected =
    mode === "unsigned" ? installed.unsigned(value) : installed(value);
  return {
    name,
    make(line) {
      const api = line === upstream ? installed : require(root);
      const fn = mode === "unsigned" ? api.unsigned : api;
      return () => fn(value);
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("APK manifest name", Buffer.from("AndroidManifest.xml")),
      measure(
        "IPA bundle resource",
        Buffer.from("Payload/Demo.app/Resources/Images/lesson-example@2x.png"),
      ),
      measure(
        "UTF-8 name to checksum bytes",
        "Payload/練習📱.app/résumé.txt",
        "bytes",
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
