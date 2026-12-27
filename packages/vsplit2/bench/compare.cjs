"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const { adb, diagnostics, chunks } = require(
  path.resolve(root, dir, "output.cjs"),
);
const upstream = "split2",
  vpm = "vsplit2";
function measure(name, expected, parts) {
  return {
    name,
    async: true,
    make(line) {
      const split =
        line === upstream
          ? require(path.resolve(root, dir, "node_modules/split2"))
          : require(root);
      return () =>
        new Promise((resolve, reject) => {
          const output = [];
          const stream = split();
          stream.on("data", (value) => output.push(value));
          stream.once("error", reject);
          stream.once("end", () => resolve(output));
          for (const part of parts) stream.write(part);
          stream.end();
        });
    },
    validate(output) {
      assert.deepEqual(output, expected);
    },
  };
}
const failure = ["Performing Streamed Install", adb[0]];
const burst = Array.from(
  { length: 128 },
  (_, i) => diagnostics[i % diagnostics.length],
);
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("ADB failure, no final LF", failure, [
        Buffer.from(failure.join("\n")),
      ]),
      measure(
        "Emulator, 17-byte writes",
        diagnostics,
        chunks(diagnostics.join("\r\n") + "\r\n", 17),
      ),
      measure("Emulator, 128-line burst", burst, [
        Buffer.from(burst.join("\n") + "\n"),
      ]),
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
