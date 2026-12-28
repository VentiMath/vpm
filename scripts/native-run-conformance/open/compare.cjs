"use strict";
const { reference, candidate, record, tools } = require("./record.cjs");
const { rebind } = require("../fixture.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const cap = (file, deps) =>
  rebind(path.join(tools, "@capacitor/cli/dist", file + ".js"), deps);
const studio = {
  darwin: "/Applications/Android Studio.app",
  linux: "/opt/Android Studio/bin/studio",
  win32: "C:\\Program Files\\Android\\Android Studio\\bin\\studio64.exe",
};
async function android(platform, module, fail = false) {
  const launch = record(module, platform, fail);
  const messages = [];
  const caller = cap("android/open", {
    open: launch.open,
    "fs-extra": { pathExists: async (p) => p === studio[platform] },
    "../log": {
      logger: {
        info: (msg) => messages.push("info"),
        error: (msg) => messages.push("error"),
      },
    },
  });
  const project =
    platform === "win32"
      ? "D:\\Math & Logic\\android"
      : "/workspace/Math & Logic/android";
  await caller.openAndroid({
    android: {
      studioPath: Promise.resolve(studio[platform]),
      platformDir: "android",
      platformDirAbs: project,
    },
  });
  const { command, args, released } = launch.last();
  assert.deepEqual(messages, [fail && module === candidate ? "error" : "info"]);
  if (!fail) assert.equal(released, true);
  if (platform === "win32") {
    if (module === candidate)
      assert.deepEqual([command, args], [studio.win32, [project]]);
    else {
      const script = Buffer.from(args.at(-1), "base64").toString("utf16le");
      assert.ok(script.includes(studio.win32) && script.includes(project));
    }
  }
  return [command, args];
}
async function ios(module, mode) {
  const launch = record(module, "darwin");
  const delays = [];
  const caller = cap("ios/open", {
    open: launch.open,
    "../common": { wait: (n) => delays.push(n) },
  });
  const project = "/One's App/Math.xcodeproj",
    workspace = "/One's App/Math.xcworkspace";
  await caller.openIOS({
    ios: {
      packageManager: Promise.resolve(mode),
      nativeXcodeProjDirAbs: project,
      nativeXcodeWorkspaceDirAbs: Promise.resolve(workspace),
    },
  });
  assert.deepEqual(delays, [3000]);
  const { command, args, released } = launch.last();
  assert.equal(released, true);
  assert.deepEqual(
    [command, args],
    ["open", [mode === "SPM" ? project : workspace]],
  );
}
async function main() {
  for (const mode of ["SPM", "CocoaPods"])
    for (const source of [reference, candidate]) await ios(source, mode);
  for (const platform of ["darwin", "linux", "win32"]) {
    const before = await android(platform, reference);
    const after = await android(platform, candidate);
    if (platform !== "win32") assert.deepEqual(after, before);
  }
  for (const source of [reference, candidate]) {
    await android("linux", source, true);
    const launch = record(source, "darwin");
    const url = "http://ionicframework.com/signup?source=capacitor";
    await launch.open(url);
    assert.deepEqual(launch.last().args, [url]);
  }
  console.log(
    "Capacitor 8.2.0 SPM, CocoaPods, three Android Studio launch plans, signup link and launch failures passed.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
