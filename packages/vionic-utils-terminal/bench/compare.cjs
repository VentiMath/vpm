"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/native-run-conformance/";
const upstream = "@ionic/utils-terminal",
  vpm = "vionic-utils-terminal";
const reference = require(
  path.resolve(root, fixture, "node_modules", upstream),
);
const labels = [
  "Pixel 8",
  "iPhone 17 (simulator)",
  "Nexus 6 (emulator)",
  "Android 日本",
  "Tablette été",
  "Test 📱",
];
const rows = Array.from({ length: 12 }, (_, i) => [
  labels[i % labels.length],
  i % 2 ? "iOS 18.3" : "API 35",
  "device-" + i,
]);
const options = { headers: ["Name", "API", "Target ID"], vsep: " " };
const wrap = { width: 60, indentation: 7 };
const message =
  "Could not find the web assets directory. Please create it and make sure it has an index.html file. You may need to compile the web assets for your app.";
const dist = path.resolve("apps", "mobile", "build", "dist");
function measure(name, work) {
  const expected = work(reference);
  return {
    name,
    make(side) {
      const api = side === upstream ? reference : require(root);
      return () => work(api);
    },
    validate(out) {
      assert.equal(out, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("Device list, 12 rows", (api) => api.columnar(rows, options)),
      measure("Wrap a tagged build warning", (api) =>
        api.wordWrap(message, wrap),
      ),
      measure("Display web asset directory", (api) => api.prettyPath(dist)),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      "../vstring-width/index.cjs",
      "../vstrip-ansi/index.cjs",
      "../vwrap-ansi/index.cjs",
      "../vfast-wrap-ansi/index.cjs",
      "../vuntildify/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
