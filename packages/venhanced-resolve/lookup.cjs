"use strict";
const path = require("node:path");
const { exported, segments } = require("./maps.cjs");
function missing(request, base) {
  return Object.assign(
    new Error("Can't resolve '" + request + "' in '" + base + "'"),
    { code: "MODULE_NOT_FOUND" },
  );
}

function createLookup(options) {
  const fs = options.fileSystem || require("node:fs");
  const extensions = Array.from(
    options.extensions ?? [".js", ".json", ".node"],
  );
  const mainFields = options.mainFields ?? ["main"],
    mainFiles = options.mainFiles ?? ["index"];
  const conditions = new Set(options.conditionNames ?? []);
  const modules = options.modules ?? ["node_modules"];
  function stat(file, ctx) {
    let result;
    try {
      result = fs.probe ? fs.probe(file) : fs.statSync(file);
    } catch (e) {
      if (e.code !== "ENOENT" && e.code !== "ENOTDIR") throw e;
    }
    if (result) ctx.fileDependencies?.add(file);
    else ctx.missingDependencies?.add(file);
    return result;
  }
  function manifest(dir, ctx) {
    const file = path.join(dir, "package.json");
    if (!stat(file, ctx)?.isFile()) return;
    return fs.readJsonSync
      ? fs.readJsonSync(file)
      : JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  }
  function fileAt(base, ctx, info) {
    if (info?.isFile()) return base;
    if (!options.fullySpecified) {
      for (const ext of extensions)
        if (stat(base + ext, ctx)?.isFile()) return base + ext;
    }
  }
  // Follow package main fields into files or directories, breaking cycles
  // and falling back to the directory's index if the main field misses.
  function standalone(base, ctx, directoryOnly = false, visited, known) {
    const info = stat(base, ctx);
    if (!directoryOnly) {
      const exact = fileAt(base, ctx, info);
      if (exact) return exact;
    }
    if (!info?.isDirectory() || options.fullySpecified) return;
    if (visited?.has(base) || visited?.size >= 32) return;
    const pkg = known ?? manifest(base, ctx);
    if (pkg) {
      for (const field of mainFields) {
        const value = pkg[field];
        if (typeof value !== "string" || !value) continue;
        const next = path.resolve(base, value);
        if (next === base) continue;
        visited ??= new Set();
        visited.add(base);
        const hit = standalone(next, ctx, false, visited);
        if (hit) return hit;
      }
    }
    for (const name of mainFiles) {
      const entry = path.join(base, name);
      const found = fileAt(entry, ctx, stat(entry, ctx));
      if (found) return found;
    }
  }
  function dependency(base, request, ctx) {
    const parts = request.split("/");
    const count = request.startsWith("@") ? 2 : 1;
    if (
      parts.length < count ||
      parts.slice(0, count).some((s) => !s) ||
      !segments(request)
    )
      throw missing(request, base);
    const pkg = parts.slice(0, count).join("/");
    const inner = parts.slice(count).join("/");
    const key = inner ? "./" + inner : ".";
    for (const folder of modules) {
      const absolute = path.isAbsolute(folder);
      for (let here = base; ; ) {
        const root = path.resolve(here, folder, pkg);
        const info = stat(root, ctx);
        if (info?.isDirectory()) {
          const data = manifest(root, ctx);
          if (data?.exports != null) {
            const file = exported(root, data.exports, key, conditions);
            const result = standalone(file, ctx);
            if (!result) throw missing(request, base);
            return result;
          }
          const result = inner
            ? standalone(path.join(root, inner), ctx, request.endsWith("/"))
            : standalone(root, ctx, true, undefined, data);
          if (result) return result;
        }
        const parent = path.dirname(here);
        if (absolute || parent === here) break;
        here = parent;
      }
    }
  }
  return function lookup(input, ctx) {
    const { path: base, request } = input;
    const hash = request.indexOf("#"),
      plain = hash < 0 ? request : request.slice(0, hash);
    const q = plain.indexOf("?"),
      name = q < 0 ? plain : plain.slice(0, q);
    if (!name || name.includes("\0")) throw missing(request, base);
    const local = path.isAbsolute(name) || /^\.{1,2}(?:[\\/]|$)/.test(name);
    const file = local
      ? standalone(path.resolve(base, name), ctx, name.endsWith("/"))
      : dependency(base, name, ctx);
    if (!file) throw missing(request, base);
    const target = options.symlinks === false ? file : fs.realpathSync(file);
    ctx.fileDependencies?.add(target);
    return {
      path: target,
      context: input.context,
      query: q < 0 ? "" : plain.slice(q),
      fragment: hash < 0 ? "" : request.slice(hash),
    };
  };
}
module.exports = createLookup;
