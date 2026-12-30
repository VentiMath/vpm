"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { createRequire } = require("node:module");
const { pathToFileURL } = require("node:url");
const tag = (name) => (name === "subscript" ? "sub" : "sup");
const title = (name) => name[0].toUpperCase() + name.slice(1);
const moduleName = (name) =>
  ["starter-kit", "extensions"].includes(name) ? name : "extension-" + name;
const pkg = (name) => "vtiptap-" + moduleName(name);
const original = (name) => "@tiptap/" + moduleName(name);
const source = (name) => path.resolve(__dirname, "../../packages", pkg(name));
const pinned = (tier) => path.join(__dirname, tier);
function stage(tier, names, installed) {
  const temp = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "marks-")),
  );
  const modules = path.join(temp, "node_modules");
  fs.mkdirSync(modules);
  const host = installed || pinned(tier);
  fs.symlinkSync(
    path.join(host, "node_modules/@tiptap"),
    path.join(modules, "@tiptap"),
    "dir",
  );
  const requested = new Set(names);
  if (requested.has("starter-kit")) {
    for (const dep of Object.keys(
      require(path.join(source("starter-kit"), "package.json")).dependencies,
    )) {
      if (dep === "vtiptap-extensions") requested.add("extensions");
      else if (dep.startsWith("vtiptap-extension-"))
        requested.add(dep.slice("vtiptap-extension-".length));
    }
  }
  for (const name of requested) {
    const p = path.join(modules, pkg(name));
    if (installed) {
      fs.symlinkSync(path.join(installed, "node_modules", pkg(name)), p, "dir");
    } else {
      // Give both builds the exact same host, without resolving a second core
      // from the workspace. Only copy files listed in the candidate manifest.
      fs.mkdirSync(p);
      const meta = require(path.join(source(name), "package.json"));
      for (const file of ["package.json", ...meta.files]) {
        fs.copyFileSync(path.join(source(name), file), path.join(p, file));
      }
    }
  }
  const load = createRequire(path.join(temp, "app.cjs"));
  const esm = (name) =>
    import(pathToFileURL(path.join(modules, pkg(name), "index.mjs")).href);
  return {
    temp,
    load,
    esm,
    close() {
      fs.rmSync(temp, { recursive: true, force: true });
    },
  };
}
module.exports = { stage, title, tag, pkg, source, original, pinned };
