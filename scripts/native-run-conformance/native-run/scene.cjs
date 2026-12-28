"use strict";
const path = require("node:path");
const { mobile, discovery } = require("../fixture.cjs");
const { base, index } = require("../settings.cjs");

function scene(count = 1, hardware = true) {
  const root = path.resolve("Example SDK");
  const avdHome = path.join(root, "avd");
  const files = new Map(),
    names = [],
    devices = [];
  for (let n = 0; n < count; n++) {
    const name = n === 0 ? "example-test" : "Extra_" + n;
    const ini = name + ".ini",
      folder = path.join(avdHome, name + ".avd");
    const profile = { ...base, "avd.ini.displayname": "Demo " + n };
    if (n % 2) delete profile["avd.ini.displayname"];
    names.push(ini);
    files.set(
      path.join(avdHome, ini),
      Buffer.from(
        require("ini").encode({
          ...index,
          path: folder,
          target: "android-" + (35 + (n % 2)),
        }),
      ),
    );
    files.set(
      path.join(folder, "config.ini"),
      Buffer.from(require("ini").encode(profile)),
    );
    devices.push({ name: "Phone " + n, isAvailable: true, udid: "sim-" + n });
  }
  const apple = JSON.stringify({
    runtimes: [{ name: "iOS 18.5", version: "18.5", identifier: "iOS" }],
    devices: { iOS: devices },
  });
  const iosPhones = hardware
    ? [
        {
          name: "Phone",
          platform: "com.apple.platform.iphoneos",
          modelCode: "iPhone16,1",
          operatingSystemVersion: "18.4 (build)",
          identifier: "real-device",
          available: true,
          simulator: false,
        },
      ]
    : [];
  const phones = JSON.stringify(iosPhones);
  const lines =
    "List of devices attached\n" +
    (hardware
      ? "unit-1   device usb:1 model:Demo_1 product:mock device:phone\n"
      : "");
  const props =
    "[ro.product.manufacturer]: [Example]\n[ro.product.model]: [Demo 1]\n[ro.build.version.sdk]: [35]\n";
  const calls = [];
  const host = {
    env: { ANDROID_HOME: root, ANDROID_AVD_HOME: avdHome },
    home: root,
    async entries(dir) {
      if (dir === avdHome) return names;
      if (dir === path.join(root, "build-tools")) return ["35.0.0"];
      throw Error("unexpected directory");
    },
    async read(file) {
      if (file.endsWith("Info.plist"))
        return Buffer.from(
          "<plist><dict><key>CFBundleIdentifier</key><string>org.example.test</string></dict></plist>",
        );
      if (!files.has(file)) throw Error("unknown file " + file);
      return files.get(file);
    },
    async exec(tool, args) {
      const cmd = args.join(" ");
      if (cmd === "devices -l") return lines;
      if (cmd === "-s unit-1 shell getprop") return props;
      if (cmd === "simctl list --json") return apple;
      if (cmd === "xcdevice list --timeout 5") return phones;
      calls.push([tool, ...args]);
      if (cmd.startsWith("dump badging"))
        return "package: name='org.example.test'\nlaunchable-activity: name='.MainActivity'\n";
      if (cmd.endsWith("sys.boot_completed")) return "1";
      if (args[2] === "install") return "Success\n";
      if (
        args[2] === "reverse" ||
        args[3] === "am" ||
        args[0] === "simctl" ||
        args[0] === "devicectl"
      )
        return "";
      throw Error("unexpected arguments " + cmd);
    },
    async start() {
      throw Error("unexpected process");
    },
    async sleep() {
      throw Error("unexpected wait");
    },
  };
  return { host, calls, apple, iosPhones, root, avdHome };
}

// Exercise the installed native-run parsers, configuration readers, target
// mapping and JSON formatter. Substitute only the external tool and file I/O.
function control(platform, setup) {
  const { host, apple, iosPhones, root, avdHome } = setup;
  const format = mobile("utils/list", {}).formatTargets;
  let list;
  if (platform === "android") {
    const sdk = { root, avdHome };
    const adb = mobile("android/utils/adb", {
      "./sdk": {
        getSDKPackage: async (location) => ({ location }),
        supplementProcessEnv: () => ({}),
      },
      "../../utils/process": {
        execFile: async (tool, args) => ({
          stdout: await host.exec(tool, args),
        }),
      },
    });
    const { avds } = discovery(require("ini"), {
      readdir: host.entries,
      readFile: async (file) => (await host.read(file)).toString(),
    });
    const utils = mobile("android/utils/list", { "./adb": adb, "./avd": avds });
    list = mobile("android/list", {
      "./utils/list": utils,
      "./utils/sdk": { getSDK: async () => sdk },
    }).list;
  } else {
    const sim = mobile("ios/utils/simulator", {
      child_process: { spawnSync: () => ({ status: 0, stdout: apple }) },
    });
    const connected = iosPhones.map((d) => ({
      UniqueDeviceID: d.identifier,
      DeviceName: d.name,
      ProductType: d.modelCode,
      ProductVersion: "18.4",
    }));
    list = mobile("ios/list", {
      "./utils/device": { getConnectedDevices: async () => connected },
      "./utils/simulator": sim,
    }).list;
  }
  const flags = ["--list", "--json"];
  return async () => format(flags, await list(flags));
}
module.exports = { scene, control };
