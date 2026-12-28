"use strict";
require("../../../scripts/check-bun.cjs");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/env-paths-conformance/";
const tools = path.resolve(root, fixture, "node_modules");
const dirs = [];
function template(name, count) {
  return {
    name,
    async: true,
    make(side) {
      const api =
        side === "tar" ? require(path.join(tools, "tar")) : require(root);
      const file = path.join(tools, "@capacitor/cli/assets", name + ".tar.gz");
      const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vtar-bench-"));
      dirs.push(cwd);
      return async () => {
        await api.extract({ file, cwd });
        return cwd;
      };
    },
    validate(cwd) {
      const files = fs
        .readdirSync(cwd, { recursive: true })
        .filter((n) => fs.statSync(path.join(cwd, n)).isFile());
      assert.equal(files.length, count);
      if (name === "android-template")
        assert(fs.statSync(path.join(cwd, "gradlew")).mode & 0o100);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "tar",
    vpm: "vtar",
    cases: [
      template("capacitor-cordova-android-plugins", 4),
      template("ios-spm-template", 19),
      template("android-template", 52),
    ],
    cleanup() {
      for (const cwd of dirs) fs.rmSync(cwd, { recursive: true, force: true });
    },
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
