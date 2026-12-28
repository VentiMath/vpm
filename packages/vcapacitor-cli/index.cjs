"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");

async function inspect(file) {
  try {
    return await fs.lstat(file);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
async function json(file) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}
function check(value, message) {
  if (!value) throw new Error("vcap: " + message);
}
function pluginClasses(list) {
  if (list === undefined) return [];
  check(
    Array.isArray(list) &&
      list.every((c) => typeof c === "string" && /^[A-Za-z_]\w*$/.test(c)),
    "expected plugin class names",
  );
  return list;
}

async function project(root, platform) {
  const config = await json(path.join(root, "capacitor.config.json"));
  const pkg = await json(path.join(root, "package.json"));
  check(
    typeof config.appId === "string" &&
      config.appId &&
      typeof config.appName === "string" &&
      config.appName,
    "missing appId or appName",
  );
  check(
    typeof config.webDir === "string" &&
      /^[a-z0-9][\w.-]*$/i.test(config.webDir) &&
      !["ios", "android", "node_modules"].includes(config.webDir.toLowerCase()),
    "expected a top-level webDir",
  );
  check(
    !config[platform]?.path &&
      !config[platform]?.includePlugins &&
      !config.includePlugins &&
      !config.cordova &&
      !config.server?.url,
    "unsupported native settings",
  );
  check(
    !Object.keys(pkg.scripts ?? {}).some((s) =>
      /^capacitor:(sync|copy|update):/.test(s),
    ),
    "sync hooks are not supported",
  );
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const installed = new Map();
  const names = Object.keys(deps);
  for (let i = 0; i < names.length; i += 16) {
    await Promise.all(
      names.slice(i, i + 16).map(async (name) => {
        check(
          /^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name),
          "invalid dependency name",
        );
        const file = path.join(root, "node_modules", name, "package.json");
        let meta;
        try {
          meta = await json(file);
        } catch (e) {
          if (e.code === "ENOENT") return;
          throw e;
        }
        if (
          name !== "@capacitor/app" &&
          (meta.capacitor?.[platform] || meta.cordova?.id)
        )
          throw new Error("Unsupported native plugin " + name);
        installed.set(name, meta);
      }),
    );
  }
  const native = installed.get("@capacitor/" + platform);
  check(
    /^8\.\d+\.\d+$/.test(native?.version),
    "expected installed Capacitor 8 " + platform,
  );
  check(
    /^8\./.test(installed.get("@capacitor/core")?.version),
    "expected Capacitor core 8",
  );
  const app = installed.get("@capacitor/app");
  check(
    /^8\./.test(app?.version) && app.capacitor?.[platform]?.src === platform,
    "expected Capacitor App 8",
  );
  return { config, version: native.version };
}

// Android's app and settings files include the Cordova library even when
// no Cordova plugins are installed. Generate only the empty library it needs.
const bridge = "capacitor-cordova-android-plugins";
const variables =
  "ext {\n    cdvMinSdkVersion = rootProject.ext.minSdkVersion\n    cdvPluginPostBuildExtras = []\n    cordovaConfig = [:]\n}\n";
const library = [
  "apply plugin: 'com.android.library'",
  "android {",
  "    namespace 'capacitor.cordova.android.plugins'",
  "    compileSdk rootProject.ext.compileSdkVersion",
  "    defaultConfig {",
  "        minSdk rootProject.ext.minSdkVersion",
  "        targetSdk rootProject.ext.targetSdkVersion",
  "    }",
  "}",
  "dependencies {",
  '    implementation "androidx.appcompat:appcompat:${rootProject.ext.androidxAppCompatVersion}"',
  '    implementation "org.apache.cordova:framework:${rootProject.ext.cordovaAndroidVersion}"',
  "}",
  "",
].join("\n");

const widget =
  '<widget xmlns="http://www.w3.org/ns/widgets" xmlns:cdv="http://cordova.apache.org/ns/1.0" version="1.0.0">\n  <access origin="*" />\n</widget>\n';
const formatted = (x) => JSON.stringify(x, null, "\t") + "\n";
async function android(dir, config) {
  const settings = await fs.readFile(
    path.join(dir, "capacitor.settings.gradle"),
    "utf8",
  );
  const wiring = await fs.readFile(
    path.join(dir, "app/capacitor.build.gradle"),
    "utf8",
  );
  for (const [moduleName, folder] of [
    ["android", "android/capacitor"],
    ["app", "app/android"],
  ]) {
    check(
      settings.includes("':capacitor-" + moduleName + "'") &&
        settings.includes("../node_modules/@capacitor/" + folder + "'"),
      "missing Gradle module " + moduleName,
    );
  }
  check(
    wiring.includes("project(':capacitor-app')") &&
      wiring.includes("cordova.variables.gradle") &&
      wiring.includes("VERSION_21"),
    "expected App Gradle wiring and Java 21",
  );
  return {
    web: "app/src/main/assets/public",
    files: {
      "app/src/main/assets/capacitor.config.json": formatted(config),
      "app/src/main/assets/capacitor.plugins.json": formatted([
        {
          pkg: "@capacitor/app",
          classpath: "com.capacitorjs.plugins.app.AppPlugin",
        },
      ]),
      "app/src/main/res/xml/config.xml": widget,
      [bridge + "/cordova.variables.gradle"]: variables,
      [bridge + "/build.gradle"]: library,
      [bridge + "/src/main/AndroidManifest.xml"]:
        "<manifest><application /></manifest>\n",
    },
  };
}
async function ios(dir, config, version) {
  const file = "App/CapApp-SPM/Package.swift";
  const swift = await fs.readFile(path.join(dir, file), "utf8");
  // Update the one managed version without regenerating user-owned SwiftPM targets.
  const pin =
    /(\.package\(\s*url:\s*"https:\/\/github\.com\/ionic-team\/capacitor-swift-pm\.git",\s*exact:\s*")\d+\.\d+\.\d+("\s*\))/g;
  check(
    swift.match(pin)?.length === 1 &&
      swift.includes("../../../node_modules/@capacitor/app") &&
      /\.product\(\s*name:\s*"CapacitorApp"/.test(swift),
    "expected SwiftPM Capacitor and App references",
  );
  const classes = new Set([
    "AppPlugin",
    ...pluginClasses(config.packageClassList),
    ...pluginClasses(config.ios?.packageClassList),
  ]);
  return {
    web: "App/App/public",
    files: {
      "App/App/config.xml": widget,
      "App/App/capacitor.config.json": formatted({
        ...config,
        packageClassList: [...classes],
      }),
      [file]: swift.replace(
        pin,
        (_, prefix, suffix) => prefix + version + suffix,
      ),
    },
  };
}

async function copyWeb(from, to) {
  const input = await inspect(from);
  check(
    input?.isDirectory() &&
      (await inspect(path.join(from, "index.html")))?.isFile(),
    "webDir needs an index.html",
  );
  const pending = [""],
    files = [];
  while (pending.length) {
    const relative = pending.pop();
    await fs.mkdir(path.join(to, relative), { recursive: true });
    for (const entry of await fs.readdir(path.join(from, relative), {
      withFileTypes: true,
    })) {
      const name = path.join(relative, entry.name);
      if (entry.isDirectory()) pending.push(name);
      else {
        check(entry.isFile(), "non-file in web build " + name);
        check(
          !/^(?:cordova|cordova_plugins)\.js$/i.test(name),
          "reserved web asset " + name,
        );
        files.push(name);
      }
    }
  }
  for (let i = 0; i < files.length; i += 16) {
    const work = files
      .slice(i, i + 16)
      .map((name) => fs.copyFile(path.join(from, name), path.join(to, name)));
    const results = await Promise.allSettled(work);
    const failed = results.find((r) => r.status === "rejected");
    if (failed) throw failed.reason;
  }
  for (const stub of ["cordova.js", "cordova_plugins.js"])
    await fs.writeFile(path.join(to, stub), "");
  return files.length;
}

// Reject symlinks in managed output paths before reading or replacing files.
async function destination(root, rel, directory = false) {
  let parent = root;
  const segments = rel.split("/");
  for (const [i, key] of segments.entries()) {
    parent = path.join(parent, key);
    const stat = await inspect(parent);
    if (!stat) return false;
    check(
      i === segments.length - 1 && !directory
        ? stat.isFile()
        : stat.isDirectory(),
      "unexpected output type at " + parent,
    );
  }
  return true;
}
async function publish(dir, stage, paths) {
  const undo = [];
  try {
    for (const [i, name] of paths.entries()) {
      const target = path.join(dir, name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      const backup = path.join(stage, "saved-" + i);
      if (await inspect(target)) {
        await fs.rename(target, backup);
        undo.push(() => fs.rename(backup, target));
      }
      const source = path.join(stage, name);
      await fs.rename(source, target);
      undo.push(() => fs.rename(target, source));
    }
  } catch (error) {
    const errors = [];
    for (const restore of undo.reverse()) {
      try {
        await restore();
      } catch (e) {
        errors.push(e);
      }
    }
    if (errors.length) {
      const failure = new AggregateError(
        [error, ...errors],
        "Rollback incomplete. Recovery files at " + stage,
      );
      failure.recovery = stage;
      throw failure;
    }
    throw error;
  }
}

async function sync(platform, { cwd = process.cwd() } = {}) {
  check(
    platform === "ios" || platform === "android",
    "expected android or ios",
  );
  const root = path.resolve(cwd),
    dir = path.join(root, platform);
  check(
    (await inspect(dir))?.isDirectory(),
    "missing native project " + platform,
  );
  const { config, version } = await project(root, platform);
  if (platform === "ios")
    await destination(dir, "App/CapApp-SPM/Package.swift");
  else {
    await destination(dir, "capacitor.settings.gradle");
    await destination(dir, "app/capacitor.build.gradle");
  }
  const layout =
    platform === "ios"
      ? await ios(dir, config, version)
      : await android(dir, config);
  const files = Object.entries(layout.files);
  await destination(dir, layout.web, true);
  for (const [name] of files) await destination(dir, name);
  const stage = await fs.mkdtemp(path.join(dir, ".vcap-"));
  let clean = true;
  try {
    const count = await copyWeb(
      path.join(root, config.webDir),
      path.join(stage, layout.web),
    );
    const output = [];
    for (const [name, body] of files) {
      const target = path.join(dir, name);
      if (
        (await inspect(target)) &&
        (await fs.readFile(target, "utf8")) === body
      )
        continue;
      const temp = path.join(stage, name);
      await fs.mkdir(path.dirname(temp), { recursive: true });
      await fs.writeFile(temp, body);
      output.push(name);
    }
    await publish(dir, stage, [...output, layout.web]);
    return { platform, assets: count };
  } catch (error) {
    if (error.recovery === stage) clean = false;
    throw error;
  } finally {
    if (clean) await fs.rm(stage, { recursive: true, force: true });
  }
}
module.exports = { sync };
