"use strict";
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const path = require("node:path");
const { compileFunction } = require("node:vm");

function candidate(name) {
  if (process.env.VPM_LEAF_INSTALL)
    return createRequire(
      path.resolve(process.env.VPM_LEAF_INSTALL, "package.json"),
    )(name);
  return require("../../packages/" + name);
}
// Rebind just the selected dependency and the caller's I/O boundaries.
// Every other dependency resolves from the pinned native-run installation.
function mobile(file, substitutions) {
  const filename = require.resolve("native-run/dist/" + file + ".js");
  return rebind(filename, substitutions);
}
function rebind(filename, substitutions) {
  const local = createRequire(filename),
    mod = { exports: {} };
  const fn = compileFunction(
    readFileSync(filename, "utf8"),
    ["require", "exports", "module", "__filename", "__dirname"],
    { filename },
  );
  fn(
    (id) => (Object.hasOwn(substitutions, id) ? substitutions[id] : local(id)),
    mod.exports,
    mod,
    filename,
    path.dirname(filename),
  );
  return mod.exports;
}
function discovery(ini, io) {
  const fs = io ? { "@ionic/utils-fs": io } : {};
  const helpers = mobile("utils/ini", { ini, ...fs });
  return {
    helpers,
    avds: mobile("android/utils/avd", { "../../utils/ini": helpers, ...fs }),
  };
}
module.exports = { candidate, mobile, discovery, rebind };
