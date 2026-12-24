"use strict";
const path = require("node:path");
function invalid(message) {
  return Object.assign(new Error(message), {
    code: "ERR_INVALID_PACKAGE_TARGET",
  });
}
// Package exports may only designate paths below this package.
function segments(value) {
  if (value.includes("\\") || value.includes("\0") || /%2f|%5c/i.test(value))
    return false;
  return value.split("/").every((part) => {
    const name = decodeURIComponent(part).toLowerCase();
    return name !== "." && name !== ".." && name !== "node_modules";
  });
}
function select(map, key) {
  if (!map || typeof map !== "object" || Array.isArray(map))
    return key === "." ? [map] : [];
  const keys = Object.keys(map);
  if (!keys.some((k) => k.startsWith("."))) return key === "." ? [map] : [];
  if (keys.some((k) => !k.startsWith(".")))
    throw invalid("Mixed conditions and subpaths");
  if (Object.hasOwn(map, key)) return [map[key]];
  // Prefer the longest prefix, then the longest suffix.
  let best = -1,
    tail = -1,
    chosen = [];
  for (const pattern of keys) {
    const i = pattern.indexOf("*"),
      end = pattern.slice(i + 1);
    if (
      i < 0 ||
      i < best ||
      (i === best && end.length <= tail) ||
      key.length <= i + end.length
    )
      continue;
    if (!key.startsWith(pattern.slice(0, i)) || !key.endsWith(end)) continue;
    best = i;
    tail = end.length;
    chosen = [map[pattern], key.slice(i, key.length - tail)];
  }
  return chosen;
}
function exported(root, map, key, conditions) {
  const [rule, wildcard] = select(map, key);
  function pick(target) {
    if (target == null) return target;
    if (typeof target === "string") {
      const file =
        wildcard === undefined
          ? target
          : target.replaceAll("*", () => wildcard);
      if (!file.startsWith("./") || !segments(file.slice(2)))
        throw invalid("Invalid export target " + file);
      return path.join(root, file);
    }
    if (Array.isArray(target)) {
      let last;
      for (const entry of target) {
        try {
          const result = pick(entry);
          if (result != null) return result;
          last = undefined;
        } catch (e) {
          if (e.code !== "ERR_INVALID_PACKAGE_TARGET") throw e;
          last = e;
        }
      }
      if (last) throw last;
      return null;
    }
    if (typeof target !== "object") throw invalid("Invalid export");
    for (const condition of Object.keys(target)) {
      if (condition === "default" || conditions.has(condition)) {
        const result = pick(target[condition]);
        if (result !== undefined) return result;
      }
    }
  }
  const selected = pick(rule);
  if (!selected)
    throw Object.assign(new Error(key + " is not exported by " + root), {
      code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
    });
  return selected;
}
module.exports = { exported, segments };
