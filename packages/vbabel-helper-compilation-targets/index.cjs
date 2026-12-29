"use strict";
const browserslist = require("vbrowserslist");
const { valid, lt } = require("vsemver");
const { modules, grouped } = require("./support.json");
const engines =
  "node deno chrome opera edge firefox safari ie ios android electron samsung rhino opera_mobile".split(
    " ",
  );
const TargetNames = Object.freeze(
  Object.fromEntries(engines.map((n) => [n, n])),
);
const unreleasedLabels = Object.freeze({ safari: "tp" });
const translation = {
  and_chr: "chrome",
  and_ff: "firefox",
  ios_saf: "ios",
  ie_mob: "ie",
  op_mob: "opera_mobile",
};
const moduleQuery = Object.entries(modules)
  .filter(([name]) => name !== "electron")
  .map(([name, v]) => name + " >= " + v);
const supports = Object.create(null);
for (const [plugins, row] of grouped)
  for (const plugin of plugins) supports[plugin] = row;

function isBrowsersQueryValid(input) {
  return (
    typeof input === "string" ||
    (Array.isArray(input) && input.every((q) => typeof q === "string"))
  );
}
function version(engine, raw) {
  if (engine === "node" && (raw === true || raw === "current"))
    return process.versions.node;
  if (
    engine === "safari" &&
    typeof raw === "string" &&
    raw.toLowerCase() === "tp"
  )
    return "tp";
  if (typeof raw === "string" || typeof raw === "number") {
    const value = String(raw);
    if (/^\d/.test(value)) {
      const full = /^\d+$/.test(value)
        ? value + ".0.0"
        : /^\d+\.\d+$/.test(value)
          ? value + ".0"
          : value;
      if (valid(full)) return full;
    }
  }
  throw new TypeError(
    "Invalid version for targets." + engine + ": " + String(raw),
  );
}
function before(a, b) {
  if (a === "tp") return false;
  return b === "tp" || lt(a, b);
}
// Collapse mobile aliases before taking a minimum. For a shared release
// bucket the oldest represented version must be able to run the output.
function minima(entries) {
  const out = {};
  for (const entry of entries) {
    const split = entry.indexOf(" ");
    const browser = entry.slice(0, split),
      engine = translation[browser] || browser;
    if (!Object.hasOwn(TargetNames, engine)) continue;
    const v = version(engine, entry.slice(split + 1).split("-", 1)[0]);
    if (!out[engine] || before(v, out[engine])) out[engine] = v;
  }
  return out;
}
const cache = new Map();
function queryTargets(query) {
  const cacheable =
    query.length <= 512 &&
    (typeof query === "string" ||
      (query.length <= 32 && query.every((x) => x.length <= 512)));
  const key =
    cacheable && JSON.stringify([Math.floor(Date.now() / 86400000), query]);
  if (key && cache.has(key)) return { ...cache.get(key) };
  const result = ordered(
    minima(browserslist(query, { mobileToDesktop: true })),
  );
  if (key) {
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key, { ...result });
  }
  return result;
}
function applyModuleFloor(targets) {
  for (const engine of Object.keys(targets)) {
    const limit = modules[engine === "opera_mobile" ? "op_mob" : engine];
    if (!limit) {
      delete targets[engine];
      continue;
    }
    const floor = version(engine, limit);
    if (before(targets[engine], floor)) targets[engine] = floor;
  }
}
function getTargets(input = {}, options = {}) {
  const { esmodules, browsers, ...overrides } = input;
  if (browsers !== undefined && !isBrowsersQueryValid(browsers))
    throw new TypeError("Invalid browserslist query");
  const explicit = Object.keys(overrides);
  for (const name of explicit)
    if (!Object.hasOwn(TargetNames, name))
      throw new TypeError("Unknown compilation target " + name);
  let targets;
  if (!browsers && !explicit.length && !options.ignoreBrowserslistConfig) {
    const { browsers: selected, configFile } = browserslist.resolve(null, {
      path: options.configPath,
      config: options.configFile,
      env: options.browserslistEnv,
      mobileToDesktop: true,
    });
    if (configFile) options.onBrowserslistConfigFound?.(configFile);
    targets = minima(selected);
  } else if (browsers?.length) {
    targets = queryTargets(browsers);
    if (!esmodules && !explicit.length) return targets;
  }
  if (esmodules) {
    if (targets) applyModuleFloor(targets);
    else targets = queryTargets(moduleQuery);
  }
  targets ??= {};
  for (const name of explicit) targets[name] = version(name, overrides[name]);
  return ordered(targets);
}
function ordered(targets) {
  return Object.fromEntries(
    Object.keys(targets)
      .sort()
      .map((key) => [key, targets[key]]),
  );
}
function pretty(value) {
  if (value === "tp") return value;
  return value.split(/[+-]/, 1)[0].replace(/(?:\.0){1,2}$/, "");
}
function prettifyTargets(targets) {
  return Object.fromEntries(
    Object.entries(targets).map(([engine, v]) => [engine, pretty(v)]),
  );
}
function needsTransform(row, name, v) {
  const threshold =
    row?.[name] ?? (name === "android" ? row?.chrome : undefined);
  if (threshold === undefined) return true;
  if (v !== "tp" && !valid(v))
    throw new TypeError("Expected a full target version for " + name);
  return before(v, version(name, threshold));
}
function getInclusionReasons(item, targets, list) {
  const row = list[item],
    reasons = {};
  for (const name of Object.keys(targets)) {
    if (needsTransform(row, name, targets[name]))
      reasons[name] = pretty(targets[name]);
  }
  return reasons;
}
function isRequired(
  name,
  targets,
  { includes, excludes, compatData = supports } = {},
) {
  if (excludes?.has(name)) return false;
  if (includes?.has(name)) return true;
  const keys = Object.keys(targets);
  return (
    !keys.length ||
    keys.some((k) => needsTransform(compatData[name], k, targets[k]))
  );
}
function filterItems(
  list,
  includes,
  excludes,
  targets,
  defaultIncludes,
  defaultExcludes,
  pluginSyntaxMap,
) {
  const picked = new Set();
  const rules = { includes, excludes, compatData: list };
  for (const name of Object.keys(list)) {
    if (isRequired(name, targets, rules)) picked.add(name);
    else {
      const syntax = pluginSyntaxMap?.get(name);
      if (syntax) picked.add(syntax);
    }
  }
  for (const name of defaultIncludes || [])
    if (!excludes?.has(name)) picked.add(name);
  for (const name of defaultExcludes || [])
    if (!includes?.has(name)) picked.delete(name);
  return picked;
}
module.exports = {
  default: getTargets,
  isBrowsersQueryValid,
  TargetNames,
  unreleasedLabels,
  prettifyTargets,
  getInclusionReasons,
  isRequired,
  filterItems,
};
