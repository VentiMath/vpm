"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const {
  createRequire,
  isBuiltin,
  registerHooks,
  stripTypeScriptTypes,
} = require("node:module");
const { fileURLToPath, pathToFileURL } = require("node:url");
const asPath = (id) =>
  typeof id !== "string" || id.startsWith("file:") ? fileURLToPath(id) : id;
const relative = (s) => s.startsWith("./") || s.startsWith("../");
const isFile = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile();
const extensions = [
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".mts",
  ".cts",
  ".json",
  ".tsx",
  ".jsx",
];

function lookup(file, jsx) {
  if (isFile(file)) return file;
  const ext = path.extname(file);
  if (ext === ".js" || ext === ".mjs" || ext === ".cjs") {
    const base = file.slice(0, -2);
    if (isFile(base + "ts")) return base + "ts";
    if (jsx && ext === ".js" && isFile(base + "tsx")) return base + "tsx";
  }
  if (!extensions.includes(ext)) {
    for (const ending of extensions)
      if ((jsx || !ending.endsWith("x")) && isFile(file + ending))
        return file + ending;
  }
}
function find(file, jsx) {
  const found = lookup(file, jsx);
  if (found) return found;
  if (
    fs.statSync(file, { throwIfNoEntry: false })?.isDirectory() &&
    !isFile(path.join(file, "package.json"))
  )
    return lookup(path.join(file, "index"), jsx);
}
function resolvePath(request, parent, local, jsx) {
  const id = asPath(request);
  if (isBuiltin(id)) return id;
  if (path.isAbsolute(id) || relative(id)) {
    const file = path.resolve(parent, id),
      found = find(file, jsx);
    if (found) return found;
  }
  return local.resolve(id);
}

// The theme registry uses self-closing React components and identifier
// spreads. Skip quoted text and comments. More elaborate JSX stays a
// syntax error under Node rather than silently dropping attributes.
function icons(source) {
  const tokens =
    /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60|<([A-Z][\w$]*(?:\.[\w$]+)*)\s*(?:\{\s*\.\.\.\s*([$\w]+)\s*\}\s*)?\/>/g;
  return source.replace(tokens, (original, tag, props) =>
    tag
      ? "React.createElement(" + tag + ", " + (props ?? "null") + ")"
      : original,
  );
}

let serial = 0;
function address(file, version) {
  const url = pathToFileURL(file);
  if (version) url.searchParams.set("vjiti", version);
  return url.href;
}

// Hooks may see unrelated imports while this graph is loading. Claim only
// exact parent URLs from this graph. Keep bare package imports native.
async function nodeGraph(file, jsx, fresh) {
  const version = fresh ? String(++serial) : "";
  const root = address(file, version),
    owned = new Set([root]);
  const hooks = registerHooks({
    resolve(id, ctx, next) {
      if (!owned.has(ctx.parentURL) || !relative(id)) return next(id, ctx);
      const url = new URL(id, ctx.parentURL);
      const found = find(fileURLToPath(url), jsx);
      if (!found) return next(id, ctx);
      const child = pathToFileURL(found);
      child.search = url.search;
      child.hash = url.hash;
      if (version) child.searchParams.set("vjiti", version);
      const result = next(child.href, ctx);
      owned.add(result.url);
      return result;
    },
    load(url, ctx, next) {
      if (!owned.has(url)) return next(url, ctx);
      const file = fileURLToPath(url);
      if (jsx && /\.[tj]sx$/.test(file)) {
        const source = icons(fs.readFileSync(file, "utf8"));
        return {
          format: "module",
          source: file.endsWith(".tsx")
            ? stripTypeScriptTypes(source, {
                mode: "transform",
                sourceUrl: url,
              })
            : source,
          shortCircuit: true,
        };
      }
      return next(url, ctx);
    },
  });
  try {
    return await import(root);
  } finally {
    hooks.deregister();
  }
}

// Bun drops the search component of a file URL on import. For an
// uncached graph, save just the local module slots and put them back when
// this evaluation finishes. Packages such as React keep their identity.
const scanners = new Map();
function detach(local, file, jsx) {
  const slots = new Map();
  function visit(name) {
    if (slots.has(name)) return;
    slots.set(name, local.cache[name]);
    if (!process.versions.bun || name.endsWith(".json")) return;
    if (!/\.[cm]?[jt]sx?$/.test(name)) return;
    const ext = path.extname(name);
    const loader = ext.endsWith("x")
      ? ext.slice(1)
      : ext.endsWith("ts")
        ? "ts"
        : "js";
    if (!scanners.has(loader))
      scanners.set(loader, new Bun.Transpiler({ loader }));
    const src = fs.readFileSync(name, "utf8");
    for (const dep of scanners.get(loader).scanImports(src)) {
      if (!relative(dep.path)) continue;
      const child = find(path.resolve(path.dirname(name), dep.path), jsx);
      if (child && !child.includes(path.sep + "node_modules" + path.sep))
        visit(child);
    }
  }
  visit(file);
  for (const key of slots.keys()) delete local.cache[key];
  return () => {
    for (const [key, value] of slots) {
      if (value) local.cache[key] = value;
      else delete local.cache[key];
    }
  };
}

function view(namespace, unwrap, interop) {
  if (unwrap)
    return Object.hasOwn(namespace, "default") ? namespace.default : namespace;
  if (!interop) return namespace;
  const value = namespace.default;
  if (typeof value === "function" || (value && typeof value === "object")) {
    // Preserve the default's callable surface while exposing named exports.
    return new Proxy(value, {
      get(target, key, receiver) {
        const own = Reflect.getOwnPropertyDescriptor(target, key);
        if (own && !own.configurable) return Reflect.get(target, key, receiver);
        return Object.hasOwn(namespace, key)
          ? namespace[key]
          : Reflect.get(target, key, receiver);
      },
    });
  }
  if (!Object.hasOwn(namespace, "default"))
    return new Proxy(namespace, {
      get(target, key) {
        return key === "default" ? target : target[key];
      },
    });
  return namespace;
}
function createJiti(id, user = {}) {
  const anchor = path.resolve(asPath(id)),
    local = createRequire(anchor),
    parent = path.dirname(anchor);
  const options = {
      moduleCache: true,
      interopDefault: true,
      jsx: false,
      ...user,
    },
    cache = new Map();
  function resolve(request, opts) {
    try {
      return resolvePath(request, parent, local, options.jsx);
    } catch (err) {
      if (
        opts?.try &&
        (err.code === "MODULE_NOT_FOUND" || err.code === "ERR_MODULE_NOT_FOUND")
      )
        return;
      throw err;
    }
  }
  function esmResolve(request, opts) {
    const name = resolve(request, opts);
    if (!name || isBuiltin(name)) return name;
    return address(name);
  }
  async function load(file) {
    const fresh = !options.moduleCache;
    if (isBuiltin(file)) return import(file);
    file = fs.realpathSync.native(file);
    if (file.endsWith(".json"))
      return {
        default: JSON.parse(
          fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
        ),
      };
    // Bun can retain a directory snapshot after a same-stem .js file
    // appears next to .ts. Never silently run the sibling in its place.
    if (
      process.versions.bun &&
      file.endsWith(".js") &&
      local.resolve(file) !== file
    )
      throw Error(
        "Runtime resolved a different file for " +
          file +
          ". Restart after adding a same-name JavaScript module.",
      );
    const common = /\.c[jt]s$/.test(file);
    const bun = !!process.versions.bun;
    const restore =
      fresh && (common || bun || file.endsWith(".js"))
        ? detach(local, file, options.jsx)
        : null;
    try {
      if (common) return { default: local(file) };
      if (bun) return await import(address(file));
      return await nodeGraph(file, options.jsx, fresh);
    } finally {
      restore?.();
    }
  }
  async function importModule(request, opts = {}) {
    const key = typeof request === "string" ? request : request.href;
    let pending = cache.get(key);
    if (!pending) {
      const file = resolve(request, opts);
      if (!file) return;
      pending = load(file);
      if (options.moduleCache) cache.set(key, pending);
    }
    let ns;
    try {
      ns = await pending;
    } catch (e) {
      if (cache.get(key) === pending) cache.delete(key);
      throw e;
    }
    return view(ns, !!opts.default, options.interopDefault);
  }
  return { options, resolve, esmResolve, import: importModule };
}
module.exports = createJiti;
module.exports.createJiti = createJiti;
