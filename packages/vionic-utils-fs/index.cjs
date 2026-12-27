"use strict";
const { join } = require("node:path");
const { constants, promises: fs } = require("node:fs");
const { mkdirp, readFile, writeFile, remove } = require("vfs-extra");

// Bun can return the underlying filesystem order. Ionic consumers expect
// stable name order before they enumerate virtual devices and SDK files.
async function readdir(path) {
  return (await fs.readdir(path)).sort();
}

async function statSafe(path) {
  try {
    return await fs.stat(path);
  } catch {
    return undefined;
  }
}
async function readdirSafe(path) {
  try {
    return await readdir(path);
  } catch {
    return [];
  }
}
async function pathAccessible(path, mode) {
  try {
    await fs.access(path, mode);
    return true;
  } catch {
    return false;
  }
}
const pathReadable = (path) => pathAccessible(path, constants.R_OK);
const pathWritable = (path) => pathAccessible(path, constants.W_OK);
const pathExecutable = (path) => pathAccessible(path, constants.X_OK);
const pathExists = (path) => pathAccessible(path, constants.F_OK);
async function isExecutableFile(path) {
  return (await statSafe(path))?.isFile() === true && pathExecutable(path);
}

// Inspect a bounded batch concurrently, but deliver callbacks in directory
// order. lstat keeps a linked directory from pulling in a second tree.
async function inspect({ path, relative }) {
  let stats;
  try {
    stats = await fs.lstat(path);
    const children = stats.isDirectory() ? await readdir(path) : undefined;
    return { path, relative, stats, children };
  } catch (error) {
    return { path, relative, stats, error };
  }
}
const windowSize = 16;
async function readdirp(root, { filter, onError, walkerOptions } = {}) {
  const selected = [],
    queue = [{ path: root, relative: "" }];
  const prune = walkerOptions?.pathFilter;
  for (let i = 0; i < queue.length; ) {
    const batch = queue.slice(i, i + windowSize);
    // Release consumed paths without shifting a large array for each item.
    queue.fill(null, i, i + batch.length);
    i += batch.length;
    const results = await Promise.all(batch.map(inspect));
    for (const { path, relative, stats, children, error } of results) {
      if (stats && (!filter || filter({ path, stats }))) selected.push(path);
      if (error) {
        if (!onError) throw error;
        onError(error);
        continue;
      }
      if (!children) continue;
      for (const name of children) {
        const child = relative ? join(relative, name) : name;
        if (!prune || prune(child))
          queue.push({ path: join(path, name), relative: child });
      }
    }
  }
  return selected;
}
module.exports = {
  mkdirp,
  readFile,
  readdir,
  writeFile,
  remove,
  statSafe,
  readdirSafe,
  pathAccessible,
  pathReadable,
  pathWritable,
  pathExecutable,
  pathExists,
  isExecutableFile,
  readdirp,
};
