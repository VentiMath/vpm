"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const { sync } = require("vcapacitor-cli"),
  { project } = require("./project.fixture.cjs");
const ios = "ios/App/App",
  android = "android/app/src/main/assets",
  swift = "ios/App/CapApp-SPM/Package.swift";
function setup(t) {
  const p = project();
  t.after(p.remove);
  return p;
}
for (const [platform, base] of [
  ["ios", ios],
  ["android", android],
]) {
  test(
    platform +
      " copies binary assets, replaces stale builds and produces deterministic metadata",
    async (t) => {
      const p = setup(t);
      p.write(base + "/public/gone", "old");
      assert.deepEqual(await sync(platform, p), { platform, assets: 2 });
      assert.deepEqual(
        [...fs.readFileSync(p.file(base + "/public/assets/icon.bin"))],
        [0, 255, 13],
      );
      assert(!fs.existsSync(p.file(base + "/public/gone")));
      const first = p.read(base + "/capacitor.config.json");
      p.write("build/index.html", "updated");
      await sync(platform, p);
      assert.equal(p.read(base + "/public/index.html"), "updated");
      assert.equal(p.read(base + "/capacitor.config.json"), first);
      assert(
        !fs.readdirSync(p.file(platform)).some((n) => n.startsWith(".vcap-")),
      );
    },
  );
  test(platform + " keeps the previous build on invalid inputs", async (t) => {
    const p = setup(t);
    p.write(base + "/public/index.html", "keep");
    p.write("build/cordova.js", "bad");
    await assert.rejects(sync(platform, p), /reserved/);
    assert.equal(p.read(base + "/public/index.html"), "keep");
    assert(!fs.existsSync(p.file(base + "/capacitor.config.json")));
    fs.unlinkSync(p.file("build/index.html"));
    await assert.rejects(sync(platform, p), /index.html/);
    assert.equal(p.read(base + "/public/index.html"), "keep");
  });
}
test("SwiftPM keeps local products and adds native registrations only once", async (t) => {
  const p = setup(t),
    source = p.read(swift);
  p.config.packageClassList.push("AppPlugin", "PushBridge");
  p.config.ios.packageClassList.push("ExtraPlugin");
  p.save("capacitor.config.json", p.config);
  await sync("ios", p);
  const result = p.json(ios + "/capacitor.config.json");
  assert.deepEqual(result.packageClassList, [
    "AppPlugin",
    "LocalBridge",
    "PushBridge",
    "ExtraPlugin",
  ]);
  assert.deepEqual(result.ios, p.config.ios);
  assert.equal(p.read(swift), source.replace("8.1.0", "8.2.0"));
  assert.deepEqual(p.json("capacitor.config.json"), p.config);
  assert(!fs.existsSync(p.file(android + "/public")));
});
test("Android keeps native source and supplies the plugin and empty library", async (t) => {
  const p = setup(t);
  p.write("android/app/src/main/java/Auth.java", "keep");
  await sync("android", p);
  assert.deepEqual(p.json(android + "/capacitor.plugins.json"), [
    {
      pkg: "@capacitor/app",
      classpath: "com.capacitorjs.plugins.app.AppPlugin",
    },
  ]);
  assert.equal(p.read("android/app/src/main/java/Auth.java"), "keep");
  assert.deepEqual(p.json(android + "/capacitor.config.json"), p.config);
  assert.match(
    p.read(
      "android/capacitor-cordova-android-plugins/cordova.variables.gradle",
    ),
    /cdvPluginPostBuildExtras/,
  );
});
test("unknown native plugins, hooks and unsupported layouts reject before writing", async (t) => {
  const p = setup(t);
  await assert.rejects(sync("web", p), /android or ios/);
  p.write(swift, "// missing package");
  await assert.rejects(sync("ios", p), /SwiftPM/);
  const pkg = p.json("package.json");
  pkg.scripts = { "capacitor:sync:after": "echo example" };
  p.save("package.json", pkg);
  await assert.rejects(sync("android", p), /hooks/);
  delete pkg.scripts;
  pkg.dependencies.extra = "1.0.0";
  p.save("package.json", pkg);
  p.save("node_modules/extra/package.json", {
    capacitor: { android: { src: "android" } },
  });
  await assert.rejects(sync("android", p), /Unsupported native plugin/);
  assert(!fs.existsSync(p.file(android + "/public")));
});
test(
  "no traversal or symlink writes",
  { skip: process.platform === "win32" },
  async (t) => {
    const p = setup(t);
    p.save("capacitor.config.json", { ...p.config, webDir: "../build" });
    await assert.rejects(sync("ios", p), /webDir/);
    p.save("capacitor.config.json", p.config);
    fs.symlinkSync(p.file("package.json"), p.file("build/asset"));
    await assert.rejects(sync("ios", p), /non-file/);
    fs.unlinkSync(p.file("build/asset"));
    fs.symlinkSync(p.file("build"), p.file(android));
    await assert.rejects(sync("android", p), /unexpected output/);
    assert(!fs.existsSync(p.file("build/public")));
  },
);
test("a failed final rename rolls back the previous native metadata and site", async (t) => {
  const p = setup(t);
  await sync("ios", p);
  const original = p.read(ios + "/capacitor.config.json");
  p.config.appName = "New";
  p.save("capacitor.config.json", p.config);
  p.write("build/index.html", "new");
  const operations = require("node:fs/promises"),
    rename = operations.rename;
  let once = true;
  operations.rename = async (from, to) => {
    if (once && to === p.file(ios + "/public")) {
      once = false;
      throw new Error("test rename failed");
    }
    return rename(from, to);
  };
  try {
    await assert.rejects(sync("ios", p), /test rename failed/);
  } finally {
    operations.rename = rename;
  }
  assert.equal(p.read(ios + "/capacitor.config.json"), original);
  assert.equal(p.read(ios + "/public/index.html"), "<main>Example</main>");
});
