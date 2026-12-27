"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/native-run-conformance/";
const upstream = "@ionic/utils-fs",
  vpm = "vionic-utils-fs";
let scratch;
const levels = Array.from({ length: 12 }, (_, i) => "android-" + (25 + i));
const config = "avd.ini.encoding=UTF-8\nhw.lcd.width=1080\n".repeat(48);
function setup() {
  if (scratch) return;
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-ionic-bench-"));
  for (const n of levels) {
    const folder = path.join(scratch, "sdk", "platforms", n);
    fs.mkdirSync(path.join(folder, "lib"), { recursive: true });
    fs.writeFileSync(path.join(folder, "package.xml"), "<repository/>");
    fs.writeFileSync(path.join(folder, "source.properties"), "");
    fs.writeFileSync(path.join(folder, "lib", "package.xml"), "ignored");
  }
  fs.writeFileSync(path.join(scratch, "adb"), "", { mode: 0o755 });
  fs.writeFileSync(path.join(scratch, "config.ini"), config);
}
function measure(name, make, expected) {
  return {
    name,
    async: true,
    make(side) {
      setup();
      return make(
        side === upstream
          ? require(path.resolve(root, fixture, "node_modules", upstream))
          : require(root),
      );
    },
    validate(out) {
      assert.deepEqual(out, expected());
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure(
        "SDK discovery, 12 platforms",
        (api) => {
          const folder = path.join(scratch, "sdk");
          const options = {
            filter: (item) => path.basename(item.path) === "package.xml",
            walkerOptions: { pathFilter: (p) => path.basename(p) !== "lib" },
          };
          return () => api.readdirp(folder, options);
        },
        () =>
          levels.map((n) =>
            path.join(scratch, "sdk", "platforms", n, "package.xml"),
          ),
      ),
      measure(
        "PATH, one hit and three misses",
        (api) => {
          const paths = ["a/adb", "b/adb", "adb", "c/adb"].map((n) =>
            path.join(scratch, n),
          );
          return () =>
            Promise.all(paths.map((file) => api.isExecutableFile(file)));
        },
        () => [false, false, true, false],
      ),
      measure(
        "Read AVD settings",
        (api) => {
          const file = path.join(scratch, "config.ini");
          return () => api.readFile(file, { encoding: "utf8" });
        },
        () => config,
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      "../vfs-extra/index.cjs",
      "../vjsonfile/index.cjs",
    ],
    cleanup() {
      if (scratch) fs.rmSync(scratch, { recursive: true, force: true });
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
