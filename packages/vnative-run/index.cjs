"use strict";

const { execFile, spawn } = require("node:child_process");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { promisify } = require("node:util");
const { setTimeout: sleep } = require("node:timers/promises");
const { decode } = require("vini");
const invoke = promisify(execFile);

function localHost() {
  return {
    home: os.homedir(),
    env: process.env,
    read: fs.readFile,
    entries: fs.readdir,
    sleep,
    async exec(tool, args, timeout = 15000) {
      const { stdout } = await invoke(tool, args, {
        encoding: "utf8",
        timeout,
        maxBuffer: 8 * 1024 * 1024,
        windowsHide: true,
      });
      return stdout;
    },
    start(tool, args) {
      return new Promise((resolve, reject) => {
        const child = spawn(tool, args, {
          stdio: "ignore",
          detached: true,
          windowsHide: true,
        });
        child.once("error", reject);
        child.once("spawn", () => {
          child.unref();
          resolve();
        });
      });
    },
  };
}

function parse(argv) {
  const [platform, ...args] = argv;
  if (platform !== "ios" && platform !== "android")
    throw new TypeError("Choose android or ios");
  if (args.length === 2 && args.includes("--list") && args.includes("--json"))
    return { platform, list: true };
  const options = new Map(),
    ports = [];
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i],
      value = args[i + 1];
    if (!value || value.startsWith("-") || value.includes("\0"))
      throw new TypeError("Missing or invalid value for " + flag);
    if (flag === "--forward" && platform === "android") {
      if (
        !/^[1-9]\d{0,4}:[1-9]\d{0,4}$/.test(value) ||
        value.split(":").some((n) => +n > 65535)
      )
        throw new TypeError("Expected device:host ports in 1..65535");
      ports.push(value.split(":"));
    } else if ((flag === "--app" || flag === "--target") && !options.has(flag))
      options.set(flag, value);
    else throw new TypeError("Unknown or repeated option " + flag);
  }
  const target = options.get("--target"),
    app = options.get("--app");
  if (
    !target ||
    !app?.toLowerCase().endsWith(platform === "ios" ? ".app" : ".apk")
  )
    throw new TypeError("Expected --target and --app for " + platform);
  return { platform, target, app: path.resolve(app), ports };
}

// A failed probe on one transport must not discard a usable device on another.
async function discover(physical, virtual) {
  const [one, two] = await Promise.allSettled([physical(), virtual()]);
  const errors = [];
  function rows(result, code) {
    if (result.status === "fulfilled") return result.value;
    errors.push({
      code,
      error: String(result.reason?.message ?? result.reason),
    });
    return [];
  }
  return {
    devices: rows(one, "ERR_DEVICE_LIST"),
    virtualDevices: rows(two, "ERR_VIRTUAL_LIST"),
    errors,
  };
}

function android(host) {
  const { env, home } = host;
  const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  const tool = (dir, exe) =>
    sdk
      ? path.join(sdk, dir, exe + (process.platform === "win32" ? ".exe" : ""))
      : exe;
  const avds =
    env.ANDROID_AVD_HOME ||
    path.join(env.ANDROID_USER_HOME || path.join(home, ".android"), "avd");
  const adb = tool("platform-tools", "adb");
  const on = (id, args, timeout) =>
    host.exec(adb, ["-s", id, ...args], timeout);
  async function online() {
    const lines = (await host.exec(adb, ["devices", "-l"])).split(/\r?\n/);
    const serials = [];
    for (const line of lines) {
      const match = /^(\S+)\s+device(?:\s|$)/.exec(line);
      if (match) serials.push(match[1]);
    }
    return serials;
  }
  const emulator = (id) => /^emulator-\d+$/.test(id);
  async function phones() {
    const ids = (await online()).filter((id) => !emulator(id));
    return Promise.all(
      ids.map(async (id) => {
        const properties = await on(id, ["shell", "getprop"]);
        const values = new Map();
        for (const m of properties.matchAll(
          /^\[([^\]]+)\]: \[([^\r\n]*)\]\r?$/gm,
        ))
          values.set(m[1], m[2]);
        const model = [
          values.get("ro.product.manufacturer"),
          values.get("ro.product.model"),
        ]
          .filter(Boolean)
          .join(" ");
        return {
          platform: "android",
          id,
          model: model || id,
          sdkVersion: values.get("ro.build.version.sdk") || "",
        };
      }),
    );
  }
  async function profiles() {
    let names;
    try {
      names = await host.entries(avds);
    } catch (e) {
      if (e.code === "ENOENT") return [];
      throw e;
    }
    const rows = await Promise.all(
      names
        .filter((f) => f.endsWith(".ini"))
        .map(async (file) => {
          const id = file.slice(0, -4);
          if (!/^[\w][\w.-]*$/.test(id)) return;
          try {
            const meta = decode(
              Buffer.from(await host.read(path.join(avds, file))).toString(),
            );
            if (
              typeof meta.path !== "string" ||
              !path.isAbsolute(meta.path) ||
              typeof meta.target !== "string"
            )
              return;
            const settings = decode(
              Buffer.from(
                await host.read(path.join(meta.path, "config.ini")),
              ).toString(),
            );
            const label = settings["avd.ini.displayname"];
            const name =
              typeof label === "string" && label
                ? label
                : id.replaceAll("_", " ");
            return {
              platform: "android",
              id,
              name,
              sdkVersion: meta.target.replace(/^android-/, ""),
            };
          } catch (e) {
            if (e.code !== "ENOENT") throw e;
          }
        }),
    );
    return rows.filter(Boolean);
  }
  async function findEmulator(name) {
    const serials = (await online()).filter(emulator);
    for (const serial of serials) {
      const value = await on(serial, ["emu", "avd", "name"]);
      if (value.split(/\r?\n/, 1)[0].trim() === name) return serial;
    }
  }
  async function ready(target, virtual) {
    let serial = target;
    if (virtual) {
      serial = await findEmulator(target);
      if (!serial)
        await host.start(tool("emulator", "emulator"), ["-avd", target]);
    }
    const deadline = Date.now() + 180000;
    for (let i = 0; i < 180 && Date.now() < deadline; i++) {
      if (!serial) serial = await findEmulator(target);
      if (
        serial &&
        (
          await on(serial, ["shell", "getprop", "sys.boot_completed"])
        ).trim() === "1"
      )
        return serial;
      await host.sleep(1000);
    }
    throw new Error("Android boot timed out for " + target);
  }
  async function activity(app) {
    let aapt = "aapt";
    if (sdk) {
      const versions = (
        await host.entries(path.join(sdk, "build-tools"))
      ).filter((v) => /^\d+\.\d+\.\d+$/.test(v));
      const latest = versions.sort((a, b) =>
        b.localeCompare(a, "en", { numeric: true }),
      )[0];
      if (!latest) throw new Error("Android SDK build-tools missing");
      aapt = tool(path.join("build-tools", latest), "aapt");
    }
    const info = await host.exec(aapt, ["dump", "badging", app]);
    const pkg = /^package: name='([A-Za-z][\w.]*)'/m.exec(info)?.[1];
    const main = /^launchable-activity: name='([A-Za-z_.][\w.]*)'/m.exec(
      info,
    )?.[1];
    if (!pkg || !main) throw new Error("APK has no supported launch activity");
    return pkg + "/" + main;
  }
  async function launch({ target, app, ports }, virtual) {
    const component = await activity(app);
    const serial = await ready(target, virtual);
    const installed = await on(serial, ["install", "-r", "-t", app], 120000);
    if (!/^Success\s*$/m.test(installed))
      throw new Error("Android installation failed: " + installed);
    for (const [device, hostPort] of ports)
      await on(serial, ["reverse", "tcp:" + device, "tcp:" + hostPort]);
    const result = await on(
      serial,
      ["shell", "am", "start", "-W", "-n", component],
      60000,
    );
    if (/^Error|^Status:\s*(?!ok\b)\S+/im.test(result))
      throw new Error("Android launch failed: " + result);
  }
  return { list: () => discover(phones, profiles), launch };
}

function ios(host) {
  async function phones() {
    const rows = JSON.parse(
      await host.exec("xcrun", ["xcdevice", "list", "--timeout", "5"]),
    );
    return rows
      .filter(
        (d) =>
          d.platform === "com.apple.platform.iphoneos" &&
          !d.simulator &&
          d.available &&
          d.identifier,
      )
      .map((d) => ({
        platform: "ios",
        id: d.identifier,
        name: d.name,
        model: d.modelCode || d.modelName,
        sdkVersion: d.operatingSystemVersion.split(" ")[0],
      }));
  }
  async function simulators() {
    const { runtimes, devices } = JSON.parse(
      await host.exec("xcrun", ["simctl", "list", "--json"]),
    );
    const rows = [];
    for (const rt of runtimes) {
      if (!/^iOS\b/.test(rt.name) || rt.isAvailable === false) continue;
      for (const device of devices[rt.identifier] ?? devices[rt.name] ?? []) {
        if (device.isAvailable && device.udid)
          rows.push({
            platform: "ios",
            id: device.udid,
            name: device.name,
            sdkVersion: rt.version,
          });
      }
    }
    return rows.sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
  }
  async function launch({ app, target }, virtual) {
    const bytes = Buffer.from(await host.read(path.join(app, "Info.plist")));
    const info =
      bytes.subarray(0, 8).toString() === "bplist00"
        ? require("vbplist-parser").parseBuffer(bytes)[0]
        : require("vplist").parse(bytes);
    const id = info?.CFBundleIdentifier;
    if (typeof id !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(id))
      throw new Error("Invalid bundle identifier");
    if (virtual) {
      await host.exec("xcrun", ["simctl", "bootstatus", target, "-b"], 180000);
      await host.exec("xcrun", ["simctl", "install", target, app], 120000);
      await host.exec(
        "xcrun",
        ["simctl", "launch", "--terminate-running-process", target, id],
        60000,
      );
    } else {
      const device = ["devicectl", "device"];
      await host.exec(
        "xcrun",
        [...device, "install", "app", "--device", target, app],
        120000,
      );
      await host.exec(
        "xcrun",
        [
          ...device,
          "process",
          "launch",
          "--device",
          target,
          "--terminate-existing",
          id,
        ],
        60000,
      );
    }
  }
  return { list: () => discover(phones, simulators), launch };
}

async function run(argv, host = localHost()) {
  const request = parse(argv);
  const adapter = request.platform === "android" ? android(host) : ios(host);
  const result = await adapter.list();
  if (request.list) return JSON.stringify(result);
  const matches = [...result.devices, ...result.virtualDevices].filter(
    (d) => d.id === request.target,
  );
  if (matches.length !== 1) {
    const detail = result.errors.map((e) => e.error).join(", ");
    throw new Error(
      (matches.length ? "Ambiguous" : "Unavailable") +
        " target " +
        request.target +
        (detail ? " (" + detail + ")" : ""),
    );
  }
  await adapter.launch(request, result.virtualDevices.includes(matches[0]));
  return "";
}
module.exports = { run };
