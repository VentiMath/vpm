"use strict";
const fs = require("node:fs");
const { resolve } = require("node:path");
const { match, parent } = require("./paths.cjs");

module.exports = function find(start, visit) {
  let folder = resolve(start);
  // The working directory is already known to be a directory. Other
  // starting points may be files, including files without an extension.
  if (folder !== process.cwd() && !fs.statSync(folder).isDirectory())
    folder = parent(folder);
  while (folder !== undefined) {
    const answer = visit(folder, fs.readdirSync(folder));
    if (answer) return match(folder, answer);
    folder = parent(folder);
  }
};
