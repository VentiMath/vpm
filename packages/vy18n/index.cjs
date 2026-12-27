"use strict";

const { readFileSync, statSync } = require("node:fs");
const { join, resolve } = require("node:path");
const { format } = require("node:util");

function localeName(value) {
  if (typeof value !== "string" || !/^[a-z0-9][a-z0-9_.@-]*$/i.test(value))
    throw new TypeError("Expected a locale name, not a path");
  return value;
}

// Always try the caller's spelling first. A dialect can have its own
// file even when the language has no general catalog.
function* filenames(name, fallback) {
  yield name;
  if (!fallback) return;
  const base = name.split(/[.@]/, 1)[0];
  if (base !== name) yield base;
  if (base.includes("-")) yield base.replaceAll("-", "_");
  else if (base.includes("_")) yield base.replaceAll("_", "-");
  const language = base.split(/[-_]/, 1)[0];
  if (language !== base) yield language;
}

function readMessages(directory, name, fallback) {
  for (const stem of filenames(name, fallback)) {
    const file = join(directory, stem + ".json");
    // Regional variants routinely miss. Avoid creating an exception for
    // each spelling. Still tolerate a catalog disappearing before read.
    if (
      fallback &&
      /[-_.@]/.test(stem) &&
      !statSync(file, { throwIfNoEntry: false })
    )
      continue;
    let json;
    try {
      json = readFileSync(file, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    const data = JSON.parse(json);
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new TypeError("Expected a message dictionary in " + file);
    return Object.setPrototypeOf(data, null);
  }
  return Object.create(null);
}
function render(text, args, count) {
  const callback = typeof args.at(-1) === "function" ? args.pop() : undefined;
  if (count !== undefined && text.includes("%d")) args.unshift(count);
  const result = args.length ? format(text, ...args) : text;
  callback?.();
  return result;
}

module.exports = function y18n({
  directory = "./locales",
  locale = "en",
  updateFiles = false,
  fallbackToLanguage = true,
} = {}) {
  if (updateFiles)
    throw new TypeError(
      "vy18n is read-only. Use updateLocale for in-memory messages.",
    );
  const root = resolve(directory);
  let current = localeName(locale);
  const catalogs = new Map();
  let active;
  function messages() {
    if (!active) {
      active = catalogs.get(current);
      if (!active) {
        active = readMessages(root, current, fallbackToLanguage);
        catalogs.set(current, active);
      }
    }
    return active;
  }
  function __(key, ...args) {
    if (Array.isArray(key)) key = key.join("%s");
    const translation = messages()[key];
    const text = typeof translation === "string" ? translation : key;
    return args.length ? render(text, args) : text;
  }
  function __n(single, plural, count, ...args) {
    const form = count === 1 ? "one" : "other";
    const entry = messages()[single];
    const text =
      entry && typeof entry === "object" && Object.hasOwn(entry, form)
        ? entry[form]
        : undefined;
    return render(
      typeof text === "string" ? text : count === 1 ? single : plural,
      args,
      count,
    );
  }
  return {
    __,
    __n,
    get locale() {
      return current;
    },
    getLocale: () => current,
    setLocale(name) {
      current = localeName(name);
      active = undefined;
    },
    updateLocale(patch) {
      Object.assign(messages(), patch);
    },
  };
};
