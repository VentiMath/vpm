"use strict";
const { mkdirSync } = require("node:fs");
const path = require("node:path");
const pkgDir = require("vpkg-dir");

// For one file the file path itself is a valid starting point for the
// ancestor walk. For several files compare whole path components.
function commonStart(cwd, files) {
  const list = typeof files === "string" ? [files] : files;
  if (!Array.isArray(list) || list.length === 0)
    throw new TypeError("Expected one or more file paths");
  let shared = path.resolve(cwd, list[0]);
  for (let i = 1; i < list.length; i++) {
    const file = path.resolve(cwd, list[i]);
    while (true) {
      const tail = path.relative(shared, file);
      if (path.isAbsolute(tail)) return null;
      if (tail !== ".." && !tail.startsWith(".." + path.sep)) break;
      const parent = path.dirname(shared);
      if (parent === shared) return null;
      shared = parent;
    }
  }
  return shared;
}

const unsafe = /^(?:[\\/]|[a-z]:)|(?:^|[\\/])\.\.(?:[\\/]|$)|\0/i;
function checkPart(part) {
  if (typeof part !== "string" || unsafe.test(part))
    throw new TypeError(
      "Expected a relative cache path without parent segments",
    );
}

function findCacheDir({ name, cwd, files, create, thunk }) {
  checkPart(name);
  if (!name || /^(?:\.[\\/]+)*\.?$/.test(name))
    throw new TypeError("Expected a cache name");
  const start = files === undefined ? cwd : commonStart(cwd ?? ".", files);
  if (start === null) return null;
  const root = pkgDir.sync(start);
  if (root === null) return null;
  const directory = path.join(root, "node_modules", ".cache", name);
  if (create) mkdirSync(directory, { recursive: true });
  if (!thunk) return directory;
  return (...parts) => {
    for (const part of parts) checkPart(part);
    return path.join(directory, ...parts);
  };
}
module.exports = findCacheDir;
