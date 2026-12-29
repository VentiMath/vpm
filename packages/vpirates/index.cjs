"use strict";

const Module = require("node:module");
const { extname, resolve } = require("node:path");
const { readFileSync } = require("node:fs");
const installed = new WeakMap();
// Bun parses the .js fallback before invoking _compile. With no JSX or
// TSX loader to delegate to, let matching hooks see the original text.
function readSource(mod, filename) {
  return mod._compile(readFileSync(filename, "utf8"), filename);
}
const dependency = /(?:^|[\\/])node_modules(?:[\\/]|$)/;

// Ordinary assignments leave a writable property's flags intact. Save the
// full descriptor for accessors and read-only properties that need replacing.
function install(table, key, load) {
  if (!(key in table)) {
    table[key] = load;
    return undefined;
  }
  const old = Object.getOwnPropertyDescriptor(table, key);
  if (old?.writable) table[key] = load;
  else
    Object.defineProperty(table, key, {
      value: load,
      writable: true,
      configurable: true,
      enumerable: old?.enumerable ?? true,
    });
  return old;
}

function restoreLoader(group) {
  const { table, extension, load, old } = group;
  if (table[extension] !== load) return;
  if (!old) delete table[extension];
  else if (old.writable) table[extension] = old.value;
  else Object.defineProperty(table, extension, old);
}

function intercept(mod, filename, previous, receiver, selected) {
  const compile = mod._compile;
  const own = Object.hasOwn(mod, "_compile");
  // Bun exposes the compiler through a setter. Defining a new property
  // shadows that setter without changing the compiler used by the loader.
  function restore() {
    if (mod._compile !== compileOnce) return;
    if (!own && Object.hasOwn(mod, "_compile")) delete mod._compile;
    else mod._compile = compile;
  }
  function compileOnce(source, ...args) {
    // Restore before invoking user code, including a nested require or throw.
    restore();
    const input = source;
    for (let i = selected.length - 1; i >= 0; --i) {
      const transform = selected[i].hook;
      source = transform(source, filename);
      if (typeof source !== "string")
        throw new TypeError(
          "The hook for " + filename + " must return a string",
        );
    }
    // Node passes a format hint to _compile. When the only hook has
    // emitted JS, keep the original module kind without stripping types
    // again. Ignored files and mixed hook chains keep their native hint.
    if (selected.length === 1 && selected[0].javascript && source !== input) {
      if (args[1] === "typescript") args[1] = undefined;
      else if (args[1] === "commonjs-typescript") args[1] = "commonjs";
      else if (args[1] === "module-typescript") args[1] = "module";
    }
    return compile.call(this, source, ...args);
  }
  mod._compile = compileOnce;
  try {
    return previous.call(receiver, mod, filename);
  } finally {
    // A loader can fail or return without ever calling _compile.
    restore();
  }
}

function attach(table, extension, entry) {
  const current = table[extension];
  let group = installed.get(current);
  if (!group || group.table !== table || group.extension !== extension) {
    const previous = current ?? table[".js"];
    if (typeof previous !== "function")
      throw new TypeError("No loader for " + extension);
    const loader =
      process.versions.bun &&
      !current &&
      (extension === ".tsx" || extension === ".jsx")
        ? readSource
        : previous;
    const load = function dispatch(mod, filename) {
      const entries = group.entries;
      if (!entries.length || extname(filename) !== extension)
        return previous.call(this, mod, filename);
      // Babel Register handles filtering in its own client. This frequent
      // single-hook path can reuse the immutable registration snapshot.
      if (entries.length === 1 && !entries[0].ignore && !entries[0].matcher)
        return intercept(mod, filename, loader, this, entries);
      const path = resolve(filename);
      const skip = dependency.test(path);
      const selected = [];
      // Selection runs from newest to oldest. Immutable snapshots also
      // allow a matcher to add or remove hooks for subsequent loads.
      for (let i = entries.length - 1; i >= 0; --i) {
        const { ignore, matcher } = entries[i];
        if (skip && ignore) continue;
        if (!matcher || matcher(path)) selected.push(entries[i]);
      }
      if (!selected.length) return previous.call(this, mod, filename);
      return intercept(mod, filename, loader, this, selected);
    };
    group = {
      table,
      extension,
      entries: [entry],
      load,
      old: install(table, extension, load),
    };
    installed.set(load, group);
  } else {
    group.entries = group.entries.concat(entry);
  }
  return group;
}

function detach(groups, entry) {
  for (const group of groups) {
    if (group.entries.length === 1) {
      group.entries = [];
      installed.delete(group.load);
      restoreLoader(group);
    } else group.entries = group.entries.filter((item) => item !== entry);
  }
}

function addHook(hook, options = {}) {
  const { extensions, exts, extension, ext, matcher, ignoreNodeModules } =
    options;
  if (typeof hook !== "function") throw new TypeError("Expected a source hook");
  if (matcher != null && typeof matcher !== "function")
    throw new TypeError("Expected a matcher function");
  const names = extensions ?? exts ?? extension ?? ext ?? ".js";
  const unique = new Set(Array.isArray(names) ? names : [names]);
  for (const key of unique) {
    if (
      typeof key !== "string" ||
      key.length < 2 ||
      !key.startsWith(".") ||
      /[\\/\0]/.test(key)
    )
      throw new TypeError("Invalid extension: " + String(key));
  }
  const groups = [];
  const entry = {
    hook,
    matcher,
    ignore: ignoreNodeModules !== false,
    javascript: options.output === "javascript",
  };
  try {
    for (const key of unique)
      groups.push(attach(Module._extensions, key, entry));
  } catch (error) {
    detach(groups, entry);
    throw error;
  }
  return function revert() {
    detach(groups, entry);
    groups.length = 0;
  };
}
exports.addHook = addHook;
