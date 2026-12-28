"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { candidate, rebind } = require("../fixture.cjs");
const { scene, control } = require("./scene.cjs");
const api = candidate("vnative-run");
const cli = path.resolve(
  __dirname,
  "../../env-paths-conformance/node_modules/@capacitor/cli/dist",
);
const packageDir = process.env.VPM_LEAF_INSTALL
  ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules/vnative-run")
  : path.resolve(__dirname, "../../../packages/vnative-run");
const bin = path.join(
  packageDir,
  require(path.join(packageDir, "package.json")).bin["vnative-run"],
);

async function capacitor(platform, setup, expected) {
  const { host, calls, root } = setup;
  const commands = [];
  const native = rebind(path.join(cli, "util/native-run.js"), {
    "./node": {
      resolveNode: (_, pkg, file) => {
        assert.equal(pkg, "native-run");
        assert.equal(file, "bin/native-run");
        return bin;
      },
    },
    "./subprocess": {
      runCommand: async (p, args) => {
        assert.equal(p, bin);
        commands.push(args);
        return api.run(args, host);
      },
    },
  });
  const targets = await native.getPlatformTargets(platform);
  assert.deepEqual(targets, [
    ...expected.devices.map((t) => ({ ...t, virtual: false })),
    ...expected.virtualDevices.map((t) => ({ ...t, virtual: true })),
  ]);
  const builds = [];
  const config = {
    android: { appDir: "app", platformDirAbs: root },
    ios: {
      scheme: "Example",
      packageManager: "SPM",
      nativeXcodeProjDirAbs: path.join(root, "Example.xcodeproj"),
      platformDirAbs: root,
      nativeProjectDirAbs: root,
    },
  };
  const loader = rebind(path.join(cli, platform, "run.js"), {
    "../util/native-run": native,
    "../common": {
      runTask: (_, fn) => fn(),
      parseApkNameFromFlavor: () => "app-debug.apk",
      promptForPlatformTarget: (options, selected) =>
        options.find((t) => t.id === selected),
    },
    "../util/subprocess": {
      runCommand: async (...args) => {
        builds.push(args);
      },
    },
  });
  if (platform === "android") {
    await loader.runAndroid(config, {
      target: "unit-1",
      forwardPorts: "8100:3010",
    });
    assert.equal(builds[0][0], "./gradlew");
    assert.deepEqual(commands.at(-1), [
      "android",
      "--app",
      path.join(root, "app/build/outputs/apk/debug/app-debug.apk"),
      "--target",
      "unit-1",
      "--forward",
      "8100:3010",
    ]);
    assert.deepEqual(calls.at(-2).slice(1), [
      "-s",
      "unit-1",
      "reverse",
      "tcp:8100",
      "tcp:3010",
    ]);
    assert.equal(calls.at(-1).at(-1), "org.example.test/.MainActivity");
  } else {
    for (const [target, destination] of [
      ["sim-0", "iphonesimulator"],
      ["real-device", "iphoneos"],
    ]) {
      await loader.runIOS(config, { target });
      assert.equal(builds.at(-1)[0], "xcrun");
      assert.deepEqual(commands.at(-1), [
        "ios",
        "--app",
        path.join(
          root,
          "DerivedData",
          target,
          "Build/Products",
          "Debug-" + destination,
          "Example.app",
        ),
        "--target",
        target,
      ]);
      assert.equal(calls.at(-1).at(-1), "org.example.test");
    }
  }
}
function executable() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vnative-"));
  try {
    const tools = path.join(tmp, "platform-tools");
    fs.mkdirSync(tools);
    fs.writeFileSync(
      path.join(tools, "adb"),
      '#!/bin/sh\ncase "$1" in\ndevices) echo "recorded device" ;;\n-s) echo "[ro.product.model]: [Recorded]" ;;\n*) exit 5 ;;\nesac\n',
      { mode: 0o755 },
    );
    const env = { ...process.env, ANDROID_HOME: tmp, ANDROID_AVD_HOME: tmp };
    const output = execFileSync(
      process.execPath,
      [bin, "android", "--list", "--json"],
      { env, encoding: "utf8", timeout: 10000 },
    );
    assert.equal(JSON.parse(output).devices[0].model, "Recorded");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
(async () => {
  let n = 0;
  for (const platform of ["android", "ios"])
    for (const count of [0, 1, 4, 12])
      for (const hardware of [false, true]) {
        const setup = scene(count, hardware);
        const expected = JSON.parse(await control(platform, setup)());
        const actual = JSON.parse(
          await api.run([platform, "--list", "--json"], setup.host),
        );
        assert.deepEqual(actual, expected);
        assert.equal(actual.virtualDevices.length, count);
        assert.equal(actual.devices.length, Number(hardware));
        if (count === 1 && hardware) await capacitor(platform, setup, expected);
        n++;
      }
  if (process.platform !== "win32") executable();
  console.log(
    n,
    "native-run target comparisons, Capacitor Android and iOS dispatch and isolated CLI passed",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
