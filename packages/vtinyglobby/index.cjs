"use strict";
const { fdir } = require("vfdir");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const {
  plan,
  slash,
  escapePath,
  isDynamicPattern,
  convertPathToPattern,
} = require("./patterns.cjs");
function prepare(input, opts = {}) {
  if (input && typeof input === "object" && !Array.isArray(input)) {
    opts = input;
    input = opts.patterns ?? "**/*";
  }
  const cwd = path.resolve(
    opts.cwd instanceof URL ? fileURLToPath(opts.cwd) : (opts.cwd ?? "."),
  );
  const search = plan(input, opts, cwd);
  if (!search || opts.signal?.aborted || search.maxDepth < -1) return;
  const { base, prefix, prune, accept, maxDepth } = search;
  const basePrefix = slash(base).replace(/\/$/, "") + "/";
  const nameOf = (file) =>
    prefix
      ? file === "."
        ? prefix
        : prefix.startsWith("..")
          ? path.posix.join(prefix, file)
          : prefix + "/" + file
      : file;
  if (prefix && prune(prefix)) return;
  const absolute = !!opts.absolute;
  const dirs = opts.onlyDirectories || opts.onlyFiles === false;
  const reader = new fdir({
    fs: opts.fs,
    relativePaths: true,
    includeDirs: !!dirs,
    excludeFiles: !!opts.onlyDirectories,
    signal: opts.signal,
    maxDepth,
    pathSeparator: "/",
    resolveSymlinks: opts.followSymbolicLinks !== false,
    excludeSymlinks: opts.followSymbolicLinks === false,
    exclude: (_, dir) => prune(nameOf(dir.slice(basePrefix.length, -1))),
    filters: [
      (file, dir) =>
        accept(nameOf(dir && file !== "." ? file.slice(0, -1) : file)),
    ],
  }).crawl(base);
  function finish(files) {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      files[i] = absolute
        ? file === "."
          ? basePrefix
          : basePrefix + file
        : file === "."
          ? prefix
            ? prefix + "/"
            : "."
          : nameOf(file);
    }
    return files;
  }
  return { reader, finish };
}
function globSync(input, options) {
  const p = prepare(input, options);
  return p ? p.finish(p.reader.sync()) : [];
}
async function glob(input, options) {
  const p = prepare(input, options);
  return p ? p.finish(await p.reader.withPromise()) : [];
}
module.exports = {
  glob,
  globSync,
  isDynamicPattern,
  escapePath,
  convertPathToPattern,
};
