"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
function project() {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vcap test-"));
  const file = (name) => path.join(cwd, name);
  function write(name, bytes) {
    fs.mkdirSync(path.dirname(file(name)), { recursive: true });
    fs.writeFileSync(file(name), bytes);
  }
  const save = (name, value) => write(name, JSON.stringify(value));
  const read = (name) => fs.readFileSync(file(name), "utf8");
  const json = (name) => JSON.parse(read(name));
  const config = {
    appId: "org.example.mobile",
    appName: "Demo",
    webDir: "build",
    packageClassList: ["LocalBridge", "PushBridge"],
    plugins: { Local: {} },
    ios: {
      handleApplicationNotifications: false,
      packageClassList: ["LocalBridge", "PushBridge"],
    },
  };
  const dependencies = {};
  for (const id of ["core", "cli", "android", "ios", "app"]) {
    const name = "@capacitor/" + id,
      version = id === "app" ? "8.1.1" : "8.2.0";
    dependencies[name] = version;
    const meta = { name, version };
    if (id === "app")
      meta.capacitor = { ios: { src: "ios" }, android: { src: "android" } };
    save("node_modules/" + name + "/package.json", meta);
  }
  save("package.json", { name: "app", version: "1.0.0", dependencies });
  save("capacitor.config.json", config);
  write(
    "node_modules/@capacitor/app/android/src/main/AppPlugin.java",
    'package com.capacitorjs.plugins.app;\n@CapacitorPlugin(name="App")\nclass AppPlugin {}',
  );
  write(
    "node_modules/@capacitor/app/ios/AppPlugin.swift",
    "@objc(AppPlugin) class AppPlugin {}",
  );
  write("node_modules/@capacitor/app/CapacitorApp.podspec", "");
  write("node_modules/@capacitor/app/Package.swift", "");
  write("node_modules/@capacitor/android/capacitor/build.gradle", "");
  write("build/index.html", "<main>Example</main>");
  write("build/assets/icon.bin", Buffer.from([0, 255, 13]));
  write("android/variables.gradle", "ext { minSdkVersion = 24 }");
  write("android/app/build.gradle", "");
  write("android/app/src/main/AndroidManifest.xml", "<manifest />");
  write(
    "android/capacitor.settings.gradle",
    [
      "include ':capacitor-android', ':capacitor-app'",
      "project(':capacitor-android').projectDir = file('../node_modules/@capacitor/android/capacitor')",
      "project(':capacitor-app').projectDir = file('../node_modules/@capacitor/app/android')",
    ].join("\n"),
  );
  write(
    "android/app/capacitor.build.gradle",
    [
      "android.compileOptions.sourceCompatibility = JavaVersion.VERSION_21",
      'apply from: "../capacitor-cordova-android-plugins/cordova.variables.gradle"',
      "dependencies { implementation project(':capacitor-app') }",
    ].join("\n"),
  );
  write(
    "ios/App/App.xcodeproj/project.pbxproj",
    "IPHONEOS_DEPLOYMENT_TARGET = 15.0;",
  );
  write("ios/App/App/Info.plist", "<plist><dict/></plist>");
  write(
    "ios/App/CapApp-SPM/Package.swift",
    [
      "// swift-tools-version: 5.9",
      "import PackageDescription",
      'let package = Package(name: "CapApp-SPM", dependencies: [',
      '.package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.1.0"),',
      '.package(name: "CapacitorApp", path: "../../../node_modules/@capacitor/app"),',
      '.package(name: "Local", path: "../Local")',
      '], targets: [.target(name: "CapApp-SPM", dependencies: [',
      '.product(name: "CapacitorApp", package: "CapacitorApp"),',
      '.product(name: "LocalBridge", package: "Local")])])',
    ].join("\n"),
  );
  return {
    cwd,
    config,
    file,
    read,
    json,
    write,
    save,
    remove: () => fs.rmSync(cwd, { recursive: true, force: true }),
  };
}
module.exports = { project };
