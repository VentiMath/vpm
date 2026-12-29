"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { createRequire } = require("node:module"),
  { pathToFileURL } = require("node:url");
const { folder } = require("../babel-language-conformance/examples.cjs");
const installed = path.join(__dirname, "node_modules");
const name = "@rolldown/pluginutils";
async function loadBuild(candidate) {
  const tmp = fs.mkdtempSync(path.join(installed, ".vpm-filters-")),
    modules = path.join(tmp, "node_modules");
  const clean = () => fs.rmSync(tmp, { recursive: true, force: true });
  try {
    const tool = candidate
      ? folder("vrolldown-pluginutils")
      : path.join(installed, name);
    fs.mkdirSync(path.join(modules, "@rolldown"), { recursive: true });
    fs.symlinkSync(tool, path.join(modules, name), "dir");
    const local = createRequire(path.join(tmp, "package.json"));
    for (const pkg of ["rolldown", "vite", "@vitejs/plugin-react"]) {
      const caller = path.join(modules, pkg);
      fs.cpSync(path.join(installed, pkg), caller, { recursive: true });
      const resolve = createRequire(path.join(caller, "package.json")).resolve;
      if (pkg !== "vite")
        a.equal(
          fs.realpathSync(resolve(name + "/package.json")),
          fs.realpathSync(path.join(tool, "package.json")),
        );
      else a.equal(resolve("rolldown"), local.resolve("rolldown"));
    }
    const get = (pkg) => import(pathToFileURL(local.resolve(pkg)).href);
    return {
      clean,
      vite: await get("vite"),
      react: (await get("@vitejs/plugin-react")).default,
      filters: local(name),
    };
  } catch (error) {
    clean();
    throw error;
  }
}
module.exports = { loadBuild };
