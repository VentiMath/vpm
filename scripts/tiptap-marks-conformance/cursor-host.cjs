"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { pathToFileURL } = require("node:url");
const { stage } = require("./host.cjs");
const pkg = (name) => "vprosemirror-" + name;
const source = (name) => path.resolve(__dirname, "../../packages", pkg(name));
function place(root, name, installed) {
  const dest = path.join(root, "node_modules", pkg(name));
  if (installed)
    fs.symlinkSync(
      path.join(installed, "node_modules", pkg(name)),
      dest,
      "dir",
    );
  else {
    fs.mkdirSync(dest);
    const info = require(source(name) + "/package.json");
    for (const file of ["package.json", ...info.files])
      fs.copyFileSync(path.join(source(name), file), path.join(dest, file));
  }
  return dest;
}
function cursorHost(name) {
  const ctx = stage("current", [], process.env.VPM_INSTALL);
  try {
    const dir = place(ctx.temp, name, process.env.VPM_INSTALL);
    return {
      ...ctx,
      reference: "@tiptap/pm/" + name,
      subject: pkg(name),
      esm: () => import(pathToFileURL(path.join(dir, "index.mjs")).href),
    };
  } catch (e) {
    ctx.close();
    throw e;
  }
}
module.exports = { pkg, source, place, cursorHost };
