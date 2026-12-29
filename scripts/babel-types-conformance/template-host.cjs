"use strict";
const { folder, isolated } = require("./isolated.cjs");
const path = require("node:path"),
  fs = require("node:fs"),
  { createRequire } = require("node:module"),
  assert = require("node:assert/strict");
const secondary = createRequire(
  path.join(__dirname, "template-control/package.json"),
);
function host(replace, run, base, combined = false) {
  const swap = combined
    ? {
        types: "vbabel-types",
        "helper-globals": "vbabel-helper-globals",
        "compat-data": "vbabel-compat-data",
      }
    : {};
  return isolated(
    swap,
    (load, tmp) => {
      const mods = path.join(tmp, "node_modules"),
        babel = path.join(mods, "@babel");
      // Install the application's helpers in both disposable graphs. They
      // resolve the host Core's Parser, Types and Template as a single set.
      const source = path.join(
        __dirname,
        "template-control/node_modules/@babel/helpers",
      );
      fs.cpSync(source, path.join(babel, "helpers"), {
        recursive: true,
        filter: (p) =>
          !p.endsWith(".map") && path.basename(p) !== "node_modules",
      });
      if (replace) {
        const dir = folder("vbabel-template"),
          dest = path.join(babel, "template");
        const manifest = require(path.join(dir, "package.json"));
        for (const file of [
          "package.json",
          ...manifest.files.filter((f) => /\.[cm]js$/.test(f)),
        ])
          fs.copyFileSync(path.join(dir, file), path.join(dest, file));
        for (const dep of Object.keys(manifest.dependencies))
          fs.symlinkSync(folder(dep), path.join(mods, dep), "dir");
      }
      const api = load("@babel/template");
      const local = createRequire(load.resolve("@babel/helpers"));
      assert.equal(local("@babel/template"), api);
      assert.equal(load("@babel/core").template, api.default);
      assert.equal(
        typeof api.createTemplate,
        replace ? "function" : "undefined",
      );
      assert.equal(load("@babel/helpers/package.json").version, "7.28.6");
      return run(load, tmp);
    },
    base,
  );
}
module.exports = { host, secondary };
