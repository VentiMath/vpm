"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/native-run-conformance/";
const {
  scene,
  control,
} = require("../../../scripts/native-run-conformance/native-run/scene.cjs");
function list(name, platform, count, hardware) {
  const args = [platform, "--list", "--json"];
  return {
    name,
    async: true,
    make(side) {
      const setup = scene(count, hardware);
      if (side === "native-run") return control(platform, setup);
      const { run } = require(root);
      return () => run(args, setup.host);
    },
    validate(s) {
      const { devices, virtualDevices, errors } = JSON.parse(s);
      assert.deepEqual(errors, []);
      assert.equal(devices.length, Number(hardware));
      assert.equal(virtualDevices.length, count);
      assert.equal(
        virtualDevices[0].id,
        platform === "ios" ? "sim-0" : "example-test",
      );
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "native-run",
    vpm: "vnative-run",
    cases: [
      list("Android phone and one AVD", "android", 1, true),
      list("Four Android AVDs", "android", 4, false),
      list("Twelve iOS simulators", "ios", 12, false),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vini/index.cjs",
      ...[
        "package-lock.json",
        "native-run/scene.cjs",
        "fixture.cjs",
        "settings.cjs",
      ].map((f) => fixture + f),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
