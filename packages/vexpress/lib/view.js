"use strict";
const fs = require("node:fs"),
  path = require("node:path");
function isFile(name) {
  try {
    return fs.statSync(name).isFile();
  } catch {
    return false;
  }
}
function View(name, options = {}) {
  this.name = name;
  this.root = options.root;
  this.defaultEngine = options.defaultEngine;
  this.ext = path.extname(name);
  if (!this.ext) {
    if (!this.defaultEngine)
      throw new Error(
        "No default engine was specified and no extension was provided.",
      );
    this.ext = this.defaultEngine.startsWith(".")
      ? this.defaultEngine
      : "." + this.defaultEngine;
    name += this.ext;
  }
  const engines = options.engines;
  if (!engines[this.ext]) {
    const moduleName = this.ext.slice(1),
      engine = require(moduleName).__express;
    if (typeof engine !== "function")
      throw new Error(
        'Module "' + moduleName + '" does not provide a view engine.',
      );
    engines[this.ext] = engine;
  }
  this.engine = engines[this.ext];
  this.path = this.lookup(name);
}
View.prototype.lookup = function (name) {
  for (const root of [].concat(this.root)) {
    const candidate = path.resolve(root, name),
      found = this.resolve(path.dirname(candidate), path.basename(candidate));
    if (found) return found;
  }
};
View.prototype.resolve = function (directory, file) {
  for (const candidate of [
    path.join(directory, file),
    path.join(directory, path.basename(file, this.ext), "index" + this.ext),
  ])
    if (isFile(candidate)) return candidate;
};
View.prototype.render = function (options, callback) {
  let returned = false,
    called = false;
  function complete(...args) {
    if (called) return;
    called = true;
    if (returned) return callback.apply(this, args);
    process.nextTick(() => callback.apply(this, args));
  }
  try {
    this.engine(this.path, options, complete);
  } catch (error) {
    complete(error);
  }
  returned = true;
};
module.exports = View;
