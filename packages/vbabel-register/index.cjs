"use strict";
const { resolve, dirname, relative, isAbsolute, sep } = require("node:path");
const { addHook } = require("vpirates");
const clone = require("vclone-deep");
const support = require("vsource-map-support");
const openCache = require("./cache.cjs");

const defaults = [".js", ".jsx", ".es6", ".es", ".mjs", ".cjs"];
let active,
  compiling = false,
  tracing = false;
const maps = new Map();
function remember(file, map) {
  maps.delete(file);
  if (!map) return;
  if (!tracing) {
    support.install({
      environment: "node",
      handleUncaughtExceptions: false,
      retrieveSourceMap(filename) {
        const current = maps.get(filename);
        return current ? { url: null, map: current } : null;
      },
    });
    tracing = true;
  }
  if (maps.size >= 256) maps.delete(maps.keys().next().value);
  maps.set(file, map);
}

function install(options) {
  const { extensions = defaults, cache = true, ...input } = options;
  const config = clone(input);
  config.cwd = resolve(config.cwd ?? ".");
  config.caller = { name: "@babel/register", ...config.caller };
  const filter = config.only === undefined && config.ignore === undefined;
  function matches(file) {
    if (compiling) return false;
    if (!filter) return true;
    const local = relative(config.cwd, file);
    return (
      !isAbsolute(local) &&
      local !== ".." &&
      !local.startsWith(".." + sep) &&
      !local.split(sep).includes("node_modules")
    );
  }
  // Without external or layered options, a non-cached transform needs
  // only the normal Babel pass. Let Babel apply its own filters there.
  const direct =
    config.configFile === false &&
    config.babelrc === false &&
    !config.extends &&
    !config.overrides &&
    !config.env &&
    config.sourceMap === undefined;
  let compiler, store;
  function transform(source, file) {
    // Loading a compiler or plugin can itself issue more requires.
    if (compiling) return source;
    compiling = true;
    try {
      compiler ??= require("@babel/core");
      const enabled = cache !== false && !process.env.BABEL_DISABLE_CACHE;
      const input = {
        sourceRoot: dirname(file) + sep,
        ...clone(config),
        filename: file,
      };
      const options =
        !enabled && direct ? input : compiler.loadOptionsSync(input);
      if (!options) {
        maps.delete(file);
        return source;
      }
      const build = () =>
        compiler.transformSync(source, {
          ...options,
          sourceMaps: options.sourceMaps ?? "both",
          ast: false,
        });
      if (enabled && store === undefined)
        store = openCache(compiler, config) ?? null;
      const result =
        enabled && store ? store.transform(source, options, build) : build();
      remember(file, result?.map);
      return result?.code ?? source;
    } finally {
      compiling = false;
    }
  }
  const stop = addHook(transform, {
    extensions,
    matcher: matches,
    output: "javascript",
    ignoreNodeModules: false,
  });
  return () => {
    stop();
    store?.flush();
  };
}
function register(options = {}) {
  // Install first so an invalid replacement leaves the previous hook intact.
  const next = install(options);
  active?.();
  active = next;
}
function revert() {
  active?.();
  active = undefined;
}
module.exports = register;
register.default = register;
register.revert = revert;
register();
