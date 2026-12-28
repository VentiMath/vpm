"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const {
  record,
  candidate,
  reference,
} = require("../../../scripts/native-run-conformance/open/record.cjs");
const root = path.resolve(__dirname, ".."),
  upstream = "open",
  vpm = "vopen";
function scene(name, platform, target, options, expected) {
  return {
    name,
    async: true,
    make(side) {
      const launch = record(
        side === upstream ? reference : candidate,
        platform,
      );
      return async () => {
        const child = await launch.open(target, options);
        const call = launch.last();
        return call.child === child && call.released ? call.args.at(-1) : null;
      };
    },
    validate(out) {
      assert.equal(out, expected);
    },
  };
}
const workspace = "/work/Mobile App/ios/App.xcworkspace",
  project = "/work/Mobile App/android",
  url = "http://ionicframework.com/signup?source=capacitor";
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      scene("Xcode workspace", "darwin", workspace, { wait: false }, workspace),
      scene(
        "Android Studio bundle",
        "darwin",
        project,
        { app: { name: "/Applications/Android Studio.app" }, wait: false },
        project,
      ),
      scene(
        "Android Studio executable",
        "linux",
        project,
        { app: { name: "/opt/android-studio/bin/studio" }, wait: false },
        project,
      ),
      scene("Default browser", "darwin", url, undefined, url),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vis-wsl/index.cjs",
      "../../scripts/native-run-conformance/open/record.cjs",
      "../../scripts/env-paths-conformance/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
