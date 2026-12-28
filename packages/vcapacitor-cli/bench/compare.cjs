"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/native-run-conformance/capacitor-cli/";
const { project, control } = require(
  path.resolve(root, fixture, "control.cjs"),
);
const projects = [];
function mobile(platform) {
  const base =
    platform === "ios" ? "ios/App/App" : "android/app/src/main/assets";
  return {
    name: platform + " sync, 18 assets",
    async: true,
    async make(side) {
      const p = project();
      projects.push(p);
      for (let i = 0; i < 16; i++)
        p.write("build/assets/chunk-" + i + ".js", Buffer.alloc(16384, 65 + i));
      const sync = side === "vcapacitor-cli" ? require(root).sync : null;
      const go = sync ? () => sync(platform, p) : await control(p, platform);
      return async () => {
        await go();
        return p;
      };
    },
    validate(p) {
      assert.equal(
        fs.statSync(p.file(base + "/public/assets/chunk-15.js")).size,
        16384,
      );
      assert.equal(p.read(base + "/public/index.html"), "<main>Example</main>");
      assert.equal(
        p.json(base + "/capacitor.config.json").appId,
        p.config.appId,
      );
      if (platform === "android")
        assert.equal(
          p.json(base + "/capacitor.plugins.json")[0].pkg,
          "@capacitor/app",
        );
      else
        assert.match(
          p.read("ios/App/CapApp-SPM/Package.swift"),
          /exact: "8\.2\.0"/,
        );
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "@capacitor/cli",
    vpm: "vcapacitor-cli",
    cases: [mobile("android"), mobile("ios")],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "test/project.fixture.cjs",
      fixture + "control.cjs",
      "../../scripts/env-paths-conformance/package-lock.json",
    ],
    cleanup() {
      for (const p of projects) p.remove();
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
