"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { run } = require("vnative-run");
const apk = path.resolve("Project Spaces & Co", "app-debug.apk");
const app = path.resolve("Project Spaces & Co", "Product.app");
const target = "ventimath-test";
const base = path.resolve("virtual sdk");
const iosXML = Buffer.from(
  '<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>org.example.mobile</string></dict></plist>',
);
const iosBinary = Buffer.from(
  "YnBsaXN0MDDRAQJfEBJDRkJ1bmRsZUlkZW50aWZpZXJfEBJvcmcuZXhhbXBsZS5tb2JpbGUICyAAAAAAAAABAQAAAAAAAAADAAAAAAAAAAAAAAAAAAAANQ==",
  "base64",
);
function fixture() {
  const calls = [];
  const host = {
    home: base,
    env: { ANDROID_HOME: base },
    calls,
    serial: "emulator-5556",
    boot: "1",
    ios: iosXML,
    async sleep() {},
    async read(filename) {
      if (filename.endsWith("Info.plist")) return this.ios;
      if (filename.endsWith("config.ini"))
        return Buffer.from("avd.ini.displayname=Demo Phone\n");
      return Buffer.from(
        "path=" +
          path.join(base, "test.avd").replaceAll("\\", "/") +
          "\ntarget=android-35\n",
      );
    },
    async entries(folder) {
      return folder.endsWith("build-tools")
        ? ["9.0.1", "35.0.2", "37.0.0-beta1"]
        : [target + ".ini", "readme"];
    },
    async start(executable, args) {
      calls.push([executable, ...args]);
      this.serial = "emulator-5562";
    },
    async exec(tool, args) {
      calls.push([tool, ...args]);
      const cmd = args.join(" ");
      if (cmd === "devices -l")
        return (
          "List of devices attached\r\nphone device usb:1\r\npending unauthorized\r\ngone offline\r\nemulator-5554 device\r\n" +
          (host.serial ? host.serial + " device\r\n" : "")
        );
      if (cmd.endsWith("emu avd name"))
        return (
          (args[1] === host.serial ? target : "something-else") + "\r\nOK\r\n"
        );
      if (cmd.endsWith("sys.boot_completed")) return host.boot;
      if (cmd.endsWith("getprop"))
        return "[ro.product.manufacturer]: [Demo]\r\n[ro.product.model]: [New Phone]\r\n[ro.build.version.sdk]: [36]\r\n";
      if (cmd.startsWith("dump badging"))
        return (
          host.badging ??
          "package: name='org.example.mobile' versionCode='1'\nlaunchable-activity: name='.Main' label='Demo'\n"
        );
      if (args[2] === "install")
        return host.installed ?? "Performing Streamed Install\nSuccess\n";
      if (args[0] === "xcdevice")
        return JSON.stringify([
          {
            platform: "com.apple.platform.iphoneos",
            available: true,
            identifier: "phone",
            name: "Real",
            operatingSystemVersion: "18.5 (22F)",
            modelCode: "iPhone16,1",
          },
          {
            platform: "com.apple.platform.iphoneos",
            available: false,
            identifier: "away",
          },
          { platform: "com.apple.platform.macosx", available: true },
        ]);
      if (cmd === "simctl list --json")
        return JSON.stringify({
          runtimes: [
            { identifier: "i", name: "iOS 18.5", version: "18.5" },
            { identifier: "w", name: "watchOS 9" },
          ],
          devices: {
            i: [
              { udid: "sim", isAvailable: true, name: "iPhone" },
              { udid: "bad", isAvailable: false },
            ],
            w: [{ udid: "watch", isAvailable: true }],
          },
        });
      if (cmd.includes("am start")) return host.launched ?? "Status: ok\n";
      return "";
    },
  };
  return host;
}
const androidArgs = ["android", "--app", apk, "--target"];
test("only online Android phones and configured AVDs, names and API levels", async () => {
  const host = fixture();
  assert.deepEqual(
    JSON.parse(await run(["android", "--list", "--json"], host)),
    {
      devices: [
        {
          platform: "android",
          id: "phone",
          model: "Demo New Phone",
          sdkVersion: "36",
        },
      ],
      virtualDevices: [
        {
          platform: "android",
          id: target,
          name: "Demo Phone",
          sdkVersion: "35",
        },
      ],
      errors: [],
    },
  );
  assert.equal(host.calls.length, 2);
});
test("AVD name selects the right running emulator and preserves device to host port direction", async () => {
  const host = fixture();
  await run(
    [
      ...androidArgs,
      target,
      "--forward",
      "8000:3000",
      "--forward",
      "3001:3002",
    ],
    host,
  );
  const aapt = host.calls.find((c) => c[1] === "dump");
  assert(aapt[0].includes("35.0.2"));
  assert.equal(aapt[3], apk);
  assert.deepEqual(
    host.calls.slice(-4).map((c) => c.slice(1)),
    [
      ["-s", "emulator-5556", "install", "-r", "-t", apk],
      ["-s", "emulator-5556", "reverse", "tcp:8000", "tcp:3000"],
      ["-s", "emulator-5556", "reverse", "tcp:3001", "tcp:3002"],
      [
        "-s",
        "emulator-5556",
        "shell",
        "am",
        "start",
        "-W",
        "-n",
        "org.example.mobile/.Main",
      ],
    ],
  );
});
test("starts a stopped AVD, rediscovers the assigned serial and waits for boot", async () => {
  const host = fixture();
  host.serial = null;
  host.boot = "0";
  let waits = 0;
  host.sleep = async () => {
    if (++waits === 2) host.boot = "1";
  };
  await run([...androidArgs, target], host);
  assert.equal(waits, 2);
  assert.equal(
    host.calls.filter((c) => c[1] === "-avd" && c[2] === target).length,
    1,
  );
  assert.equal(host.calls.at(-1)[2], "emulator-5562");
});
test("never installs after timeout or unsafe metadata", async () => {
  for (const [prop, value, message] of [
    ["boot", "0", /timed out/],
    [
      "badging",
      "package: name='org.example;echo'\nlaunchable-activity: name='A'",
      /launch activity/,
    ],
  ]) {
    const host = fixture();
    host[prop] = value;
    await assert.rejects(run([...androidArgs, "phone"], host), message);
    assert(!host.calls.some((c) => c.includes("install")));
  }
});
test("rejects bad flags, missing values, unsafe ports and wrong platforms before probing", async () => {
  const host = fixture();
  for (const args of [
    [],
    ["web", "--list", "--json"],
    ["ios", "--list"],
    ["ios", "--app", apk, "--target", "phone"],
    [...androidArgs, "phone", "--target", "two"],
    ...["x", "0:2", "9:65536", "1:2:3", "-1:2", "1:2;"].map((p) => [
      ...androidArgs,
      "phone",
      "--forward",
      p,
    ]),
  ]) {
    await assert.rejects(run(args, host), TypeError);
  }
  assert.equal(host.calls.length, 0);
});
test("no fallback target on unknown id or ambiguous phone and AVD", async () => {
  const host = fixture();
  await assert.rejects(run([...androidArgs, "missing"], host), /Unavailable/);
  const entries = host.entries;
  host.entries = async (folder) => [...(await entries(folder)), "phone.ini"];
  await assert.rejects(run([...androidArgs, "phone"], host), /Ambiguous/);
  assert(!host.calls.some((c) => c.includes("install")));
});
test("installation and activity failures propagate on zero-exit adb reports", async () => {
  const host = fixture();
  host.installed = "Failure [INSTALL_FAILED]";
  await assert.rejects(run([...androidArgs, "phone"], host), /INSTALL_FAILED/);
  assert(!host.calls.some((c) => c.includes("start")));
  host.installed = "Success";
  host.launched = "Error type 3";
  await assert.rejects(run([...androidArgs, "phone"], host), /Error type 3/);
});
test("reports unavailable hardware discovery without losing iOS simulators", async () => {
  const host = fixture(),
    exec = host.exec;
  host.exec = async (tool, args) => {
    if (args[0] === "xcdevice") throw Error("stub unavailable");
    return exec(tool, args);
  };
  const result = JSON.parse(await run(["ios", "--json", "--list"], host));
  assert.deepEqual(result.virtualDevices, [
    { platform: "ios", id: "sim", name: "iPhone", sdkVersion: "18.5" },
  ]);
  assert.deepEqual(result.devices, []);
  assert.equal(result.errors[0].error, "stub unavailable");
});
test("XML and binary Info.plist drive simulator and physical device dispatch", async () => {
  for (const data of [iosXML, iosBinary])
    for (const id of ["phone", "sim"]) {
      const host = fixture();
      host.ios = data;
      await run(["ios", "--target", id, "--app", app], host);
      assert.deepEqual(
        host.calls.slice(2).map((c) => c.slice(1)),
        id === "sim"
          ? [
              ["simctl", "bootstatus", id, "-b"],
              ["simctl", "install", id, app],
              [
                "simctl",
                "launch",
                "--terminate-running-process",
                id,
                "org.example.mobile",
              ],
            ]
          : [
              ["devicectl", "device", "install", "app", "--device", id, app],
              [
                "devicectl",
                "device",
                "process",
                "launch",
                "--device",
                id,
                "--terminate-existing",
                "org.example.mobile",
              ],
            ],
      );
    }
});
test("no iOS install without a bundle identifier", async () => {
  const host = fixture();
  host.ios = Buffer.from("<plist><dict/></plist>");
  await assert.rejects(
    run(["ios", "--app", app, "--target", "sim"], host),
    /bundle identifier/,
  );
  assert.equal(host.calls.length, 2);
});
