"use strict";
const { stat, statSync } = require("node:fs");
const { dirname, resolve, sep } = require("node:path");

function manifest(directory) {
  return directory.endsWith(sep)
    ? directory + "package.json"
    : directory + sep + "package.json";
}
function missing(error) {
  return error.code === "ENOENT" || error.code === "ENOTDIR";
}

function sync(cwd) {
  let directory = resolve(cwd ?? ".");
  for (;;) {
    try {
      if (statSync(manifest(directory), { throwIfNoEntry: false })?.isFile())
        return directory;
    } catch (error) {
      if (!missing(error)) throw error;
    }
    const parent = dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
}

function pkgDir(cwd) {
  // A single promise spans the walk. Each step waits for the closer
  // candidate, so a distant workspace can never win a race.
  return new Promise((done, fail) => {
    let directory = resolve(cwd ?? ".");
    function checked(error, info) {
      if (error && !missing(error)) return fail(error);
      if (!error && info.isFile()) return done(directory);
      const parent = dirname(directory);
      if (directory === parent) return done(null);
      directory = parent;
      stat(manifest(directory), checked);
    }
    stat(manifest(directory), checked);
  });
}
module.exports = pkgDir;
module.exports.sync = sync;
