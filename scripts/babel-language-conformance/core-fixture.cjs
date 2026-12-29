"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const assert = require("node:assert/strict");
const { folder } = require("./examples.cjs");

// Keep Babel Core and its other dependencies unchanged. Check the package
// Core actually resolves, including when testing freshly unpacked archives.
module.exports = function withCore(packages, check) {
  const temp = fs.mkdtempSync(path.join(__dirname, "node_modules/.injection-"));
  try {
    const scope = path.join(temp, "node_modules/@babel");
    fs.cpSync(
      path.dirname(require.resolve("@babel/core/package.json")),
      path.join(scope, "core"),
      { recursive: true },
    );
    // Bun can resolve dependencies relative to the symlink under @babel.
    // Mirror the consumer's installed packages alongside it, even if npm
    // hoisted them out of their requesting package.
    if (process.env.VPM_LEAF_INSTALL) {
      const installed = path.join(process.env.VPM_LEAF_INSTALL, "node_modules");
      for (const name of fs.readdirSync(installed)) {
        if (/^v[a-z]/.test(name))
          fs.symlinkSync(
            path.join(installed, name),
            path.join(temp, "node_modules", name),
            "dir",
          );
      }
    }
    const load = createRequire(path.join(temp, "package.json"));
    const fromCore = createRequire(load.resolve("@babel/core"));
    for (const name of packages) {
      const dir = folder("vbabel-" + name);
      fs.symlinkSync(dir, path.join(scope, name), "dir");
      assert.equal(
        fs.realpathSync(fromCore.resolve("@babel/" + name + "/package.json")),
        fs.realpathSync(path.join(dir, "package.json")),
      );
    }
    check(load("@babel/core"));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
};
