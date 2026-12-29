"use strict";
const fs = require("node:fs");
const path = require("node:path");

class BrowserslistError extends Error {
  name = "BrowserslistError";
  browserslist = true;
}
function split(text) {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
function parseConfig(text) {
  const result = { defaults: [] };
  let names = ["defaults"];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split("#", 1)[0].trim();
    if (!line) continue;
    const section = /^\[([^\]]+)\]$/.exec(line);
    if (section) {
      names = section[1].trim().split(/\s+/);
      for (const key of names) {
        if (Object.hasOwn(result, key))
          throw new BrowserslistError("Duplicate section " + key);
        Object.defineProperty(result, key, {
          value: [],
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
    } else {
      const queries = split(line);
      for (const key of names) result[key].push(...queries);
    }
  }
  return result;
}
function readConfig(file) {
  return parseConfig(fs.readFileSync(file, "utf8"));
}
function readManifest(file) {
  const pkg = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  if (!Object.hasOwn(pkg, "browserslist")) return;
  const x = pkg.browserslist;
  if (typeof x === "string" || Array.isArray(x)) return { defaults: x };
  if (!x || typeof x !== "object")
    throw new BrowserslistError("Invalid browserslist in " + file);
  return x;
}
// Keep discovery and the read together. A build watcher can change environments,
// edit its manifest, or add a nearer configuration between two calls.
function discover(start) {
  if (start === false) return;
  let dir = path.resolve(start || ".");
  if (fs.statSync(dir, { throwIfNoEntry: false })?.isFile())
    dir = path.dirname(dir);
  while (true) {
    let match;
    for (const name of ["package.json", ".browserslistrc", "browserslist"]) {
      const file = path.join(dir, name);
      if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) continue;
      const config =
        name === "package.json" ? readManifest(file) : readConfig(file);
      if (!config) continue;
      if (match)
        throw new BrowserslistError(
          "Multiple browser configurations in " + dir,
        );
      match = { file, config };
    }
    if (match) return match;
    const parent = path.dirname(dir);
    if (parent === dir) return;
    dir = parent;
  }
}
function lookup(options = {}) {
  const vars = process.env;
  if (vars.BROWSERSLIST) return { query: vars.BROWSERSLIST };
  const explicit = options.config || vars.BROWSERSLIST_CONFIG;
  const found = explicit
    ? {
        file: explicit,
        config:
          path.basename(explicit) === "package.json"
            ? readManifest(explicit)
            : readConfig(explicit),
      }
    : discover(options.path);
  if (!found?.config) return {};
  const { config, file } = found;
  const env =
    options.env || vars.BROWSERSLIST_ENV || vars.NODE_ENV || "production";
  const has = Object.hasOwn(config, env);
  if (!has && options.throwOnMissing)
    throw new BrowserslistError("Missing environment " + env);
  const query = has ? config[env] : (config.defaults ?? []);
  if (
    typeof query !== "string" &&
    !(Array.isArray(query) && query.every((s) => typeof s === "string"))
  )
    throw new BrowserslistError("Expected browser queries in " + file);
  return { file, query };
}
module.exports = {
  lookup,
  BrowserslistError,
  publicConfig: {
    readConfig,
    parseConfig,
    findConfigFile: (start) => discover(start)?.file,
    findConfig: (start) => discover(start)?.config,
    loadConfig: (options) => lookup(options).query,
  },
};
