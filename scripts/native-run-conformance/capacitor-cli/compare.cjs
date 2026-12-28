"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { candidate } = require("../fixture.cjs"),
  { control, project } = require("./control.cjs");
const api = candidate("vcapacitor-cli");
function observe(p, platform) {
  const ios = platform === "ios";
  const folder = ios ? "ios/App/App" : "android/app/src/main/assets";
  const config = p.json(folder + "/capacitor.config.json");
  const web = p.file(folder + "/public");
  const assets = Object.fromEntries(
    fs
      .readdirSync(web, { recursive: true })
      .filter((n) => fs.statSync(path.join(web, n)).isFile())
      .sort()
      .map((n) => [n, fs.readFileSync(path.join(web, n))]),
  );
  assert.equal(Object.keys(assets).length, 4);
  assert.match(
    p.read(
      ios ? folder + "/config.xml" : "android/app/src/main/res/xml/config.xml",
    ),
    /<access origin="\*"/,
  );
  if (ios) {
    const swift = p.read("ios/App/CapApp-SPM/Package.swift");
    assert.match(swift, /exact: "8\.2\.0"/);
    assert.match(swift, /\.product\(name: "CapacitorApp"/);
    assert.match(swift, /node_modules\/@capacitor\/app/);
  } else {
    const android = p.read(
      "android/capacitor-cordova-android-plugins/build.gradle",
    );
    assert.match(android, /com.android.library/);
    assert.match(android, /org.apache.cordova:framework/);
    assert.match(
      p.read("android/app/capacitor.build.gradle"),
      /project\(':capacitor-app'\)/,
    );
    assert.match(
      p.read("android/capacitor.settings.gradle"),
      /node_modules\/@capacitor\/app\/android/,
    );
  }
  return {
    assets,
    config,
    plugins: ios ? [] : p.json(folder + "/capacitor.plugins.json"),
  };
}
async function check(platform) {
  const a = project(),
    b = project();
  try {
    const upstream = await control(a, platform);
    const folder = process.env.VPM_LEAF_INSTALL
      ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules/vcapacitor-cli")
      : path.resolve(__dirname, "../../../packages/vcapacitor-cli");
    const bin = path.join(
      folder,
      require(path.join(folder, "package.json")).bin.vcap,
    );
    for (const round of [1, 2]) {
      for (const p of [a, b]) p.write("build/index.html", "build " + round);
      await upstream();
      if (round === 1) await api.sync(platform, b);
      else
        execFileSync(process.execPath, [bin, "sync", platform], {
          cwd: b.cwd,
          timeout: 15000,
        });
      const expected = observe(a, platform),
        actual = observe(b, platform);
      if (platform === "ios") {
        const swift = "ios/App/CapApp-SPM/Package.swift";
        assert.deepEqual(expected.config.packageClassList, ["AppPlugin"]);
        assert(!a.read(swift).includes("LocalBridge"));
        assert(b.read(swift).includes("LocalBridge"));
        expected.config.packageClassList.push("LocalBridge", "PushBridge");
      }
      assert.deepEqual(actual, expected);
    }
  } finally {
    a.remove();
    b.remove();
  }
}
(async () => {
  await check("android");
  await check("ios");
  console.log(
    "Both Capacitor sync commands, repeated builds, CLI entry and local Swift plugin preservation passed",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
