"use strict";
const { resolve, relative, isAbsolute, sep } = require("node:path");
const { satisfies } = require("vsemver");
const { version } = require("./package.json");
const descriptor = Symbol("item");
const compiled = Symbol("resolved plugin");
const getEnv = (fallback = "development") =>
  process.env.BABEL_ENV || process.env.NODE_ENV || fallback;
function match(pattern, opts) {
  if (Array.isArray(pattern)) return pattern.some((p) => match(p, opts));
  if (typeof pattern === "function")
    return !!pattern(opts.filename, {
      envName: opts.envName,
      caller: opts.caller,
      dirname: opts.cwd,
    });
  if (!opts.filename)
    throw new TypeError("A filename is required to filter modules");
  if (pattern instanceof RegExp) return new RegExp(pattern).test(opts.filename);
  if (typeof pattern !== "string" || /[*?]/.test(pattern))
    throw new TypeError("Use a path prefix, regular expression or predicate");
  const leaf = relative(resolve(opts.cwd, pattern), opts.filename);
  return leaf !== ".." && !leaf.startsWith(".." + sep) && !isAbsolute(leaf);
}
function active(layer, opts) {
  return (
    (layer.test == null || match(layer.test, opts)) &&
    (layer.include == null || match(layer.include, opts)) &&
    (layer.exclude == null || !match(layer.exclude, opts))
  );
}
function assertVersion(range) {
  if (Number.isInteger(range)) range = "^" + range + ".0.0-0";
  if (typeof range !== "string")
    throw new TypeError("Expected a Babel major or range");
  if (!satisfies(version, range))
    throw Object.assign(
      new Error("Plugin requires Babel " + range + ", running " + version),
      { code: "BABEL_VERSION_UNSUPPORTED", version, range },
    );
}
function apiFor(base, opts, external) {
  // Factories are rebuilt for each configuration. Callers may read cache keys
  // but no file-sensitive state is shared between runs.
  const cache = (key) => (typeof key === "function" ? key() : undefined);
  cache.using = cache.invalidate = (fn) => fn();
  cache.never = cache.forever = () => {};
  return {
    ...base,
    cache,
    assertVersion,
    targets: () => ({ ...opts.targets }),
    assumption: (key) => opts.assumptions[key],
    caller: (fn) => fn(opts.caller),
    env: (test) =>
      test === undefined
        ? opts.envName
        : typeof test === "function"
          ? test(opts.envName)
          : [test].flat().includes(opts.envName),
    addExternalDependency: (file) => external.add(file),
  };
}
function item(value, dirname, type) {
  if (value?.[descriptor]) return value;
  const [raw, options, name] = Array.isArray(value) ? value : [value];
  if (options === false) return null;
  const factory = raw?.default ?? raw;
  if (
    typeof factory !== "function" &&
    (!factory || typeof factory !== "object")
  )
    throw new TypeError(type + " must be a function or object passed directly");
  return {
    [descriptor]: true,
    value: factory,
    options: options || {},
    name,
    dirname,
  };
}
function combine(opts, layer) {
  if (
    layer.extends ||
    layer.configFile ||
    layer.babelrc ||
    layer.passPerPreset ||
    layer.babelrcRoots
  )
    throw new Error(
      "Use explicit Babel options, filesystem config loading is unsupported",
    );
  for (const [k, v] of Object.entries(layer)) {
    if (
      [
        "plugins",
        "presets",
        "env",
        "overrides",
        "ignore",
        "only",
        "test",
        "include",
        "exclude",
        "cwd",
        "filename",
        "root",
        "envName",
        "targets",
      ].includes(k)
    )
      continue;
    if (k === "parserOpts" || k === "generatorOpts" || k === "assumptions")
      opts[k] = { ...opts[k], ...v };
    else opts[k] = v;
  }
}
function* options(base, raw = {}) {
  const cwd = resolve(raw.cwd ?? ".");
  const opts = {
    cwd,
    root: resolve(cwd, raw.root ?? "."),
    envName: raw.envName ?? getEnv(),
    filename: raw.filename ? resolve(cwd, raw.filename) : undefined,
    caller: raw.caller,
    targets: {},
    assumptions: {},
    cloneInputAst: true,
    plugins: [],
    presets: [],
    babelrc: false,
    configFile: false,
  };
  const groups = [],
    presets = [],
    external = new Set();
  function collect(layer) {
    if (!layer || !active(layer, opts)) return true;
    if (
      (layer.ignore && match(layer.ignore, opts)) ||
      (layer.only && !match(layer.only, opts))
    )
      return false;
    combine(opts, layer);
    if (layer.targets)
      opts.targets = require("vbabel-helper-compilation-targets").default(
        typeof layer.targets === "string" || Array.isArray(layer.targets)
          ? { browsers: layer.targets }
          : layer.targets,
        { ignoreBrowserslistConfig: true },
      );
    if (layer.plugins) groups.push(...layer.plugins);
    if (layer.presets) presets.push(...layer.presets);
    if (layer.env?.[opts.envName] && !collect(layer.env[opts.envName]))
      return false;
    for (const one of layer.overrides ?? []) if (!collect(one)) return false;
    return true;
  }
  if (!collect(raw)) return null;
  if (opts.sourceMap != null && opts.sourceMaps != null)
    throw new Error("Use only one of sourceMaps or sourceMap");
  opts.sourceMaps ??= opts.sourceMap ?? !!opts.inputSourceMap;
  delete opts.sourceMap;
  const context = apiFor(base, opts, external);
  function* evaluate(d) {
    const value =
      typeof d.value === "function"
        ? yield d.value(context, d.options, d.dirname)
        : d.value;
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new TypeError("A Babel factory must return an object");
    return value;
  }
  let budget = 256;
  while (presets.length) {
    if (--budget < 0) throw new Error("Recursive preset expansion");
    const d = item(presets.pop(), cwd, "Preset");
    if (d && !collect(yield* evaluate(d))) return null;
  }
  function* plugin(value, parents = []) {
    if (value?.[compiled]) {
      opts.plugins.push(value);
      return;
    }
    const d = item(value, cwd, "Plugin");
    if (!d) return;
    if (parents.includes(d.value))
      throw new Error("Circular plugin inheritance");
    const def = yield* evaluate(d);
    if (def.inherits)
      yield* plugin([def.inherits, d.options], parents.concat(d.value));
    const key = d.name ?? def.name ?? "plugin-" + opts.plugins.length;
    const visitor = { ...def.visitor };
    if (Object.hasOwn(visitor, "enter") || Object.hasOwn(visitor, "exit"))
      throw new TypeError("A plugin must specify node visitor types");
    base.traverse.verify(visitor);
    opts.plugins.push({
      ...def,
      key,
      options: d.options,
      visitor,
      [compiled]: true,
    });
  }
  for (const value of groups) yield* plugin(value);
  opts.externalDependencies = new Set([
    ...(raw.externalDependencies ?? []),
    ...external,
  ]);
  return opts;
}
module.exports = { options, getEnv, assertVersion, item };
