"use strict";
const fs = require("node:fs/promises");
const { resolve } = require("node:path");
const { match, parent } = require("./paths.cjs");

module.exports = async function find(start, visit) {
  let folder = resolve(start);
  if (folder !== process.cwd() && !(await fs.stat(folder)).isDirectory())
    folder = parent(folder);
  while (folder !== undefined) {
    // Wait for the callback before reading any more directories. A match
    // or rejection ends the walk even if the next directory is unreadable.
    const answer = await visit(folder, await fs.readdir(folder));
    if (answer) return match(folder, answer);
    folder = parent(folder);
  }
};
