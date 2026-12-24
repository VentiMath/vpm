"use strict";
const fs = require("node:fs"),
  p = require("node:path"),
  { createRequire } = require("node:module"),
  a = require("node:assert/strict");
function entry(name) {
  const file = p.join(
    process.env.VPM_LEAF_INSTALL ||
      p.resolve(__dirname, "../../packages", name),
    "package.json",
  );
  return createRequire(file).resolve(name);
}
function fixture(root, packages, packed = {}) {
  const base = p.join(root, "node_modules"),
    tmp = fs.mkdtempSync(p.join(base, ".vpm-sass-"));
  const modules = p.join(tmp, "node_modules");
  fs.mkdirSync(modules);
  const load = createRequire(p.join(tmp, "package.json"));
  const copy = (name) =>
    fs.cpSync(p.join(base, name), p.join(modules, name), { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(p.join(root, "package.json")));
  try {
    copy("sass-embedded");
    if (packages.includes("sync-message-port")) copy("sync-child-process");
    for (const name of packages) {
      const file = packed[name]
        ? require.resolve(p.resolve(packed[name]))
        : entry("v" + name);
      fs.symlinkSync(p.dirname(file), p.join(modules, name), "dir");
      const parent =
        name === "sync-message-port" ? "sync-child-process" : "sass-embedded";
      const resolve = createRequire(
        p.join(modules, parent, "package.json"),
      ).resolve;
      a.equal(fs.realpathSync(resolve(name)), fs.realpathSync(file));
    }
    return {
      load,
      modules,
      base,
      versions: manifest.dependencies,
      close: () => fs.rmSync(tmp, { recursive: true, force: true }),
    };
  } catch (e) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw e;
  }
}
const controls = [__dirname];
module.exports = { entry, fixture, controls };
