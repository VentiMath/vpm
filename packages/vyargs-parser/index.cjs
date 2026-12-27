"use strict";

const { normalize } = require("node:path");
const defaults = {
  "parse-numbers": true,
  "parse-positional-numbers": true,
  "camel-case-expansion": true,
  "boolean-negation": true,
  "negation-prefix": "no-",
  "short-option-groups": true,
  "populate--": false,
  "dot-notation": true,
  "duplicate-arguments-array": true,
  "strip-dashed": false,
  "strip-aliased": false,
  "halt-at-non-option": false,
  // yargs reads this configuration record even with no arrays or nargs.
  "combine-arrays": false,
  "flatten-duplicate-arrays": true,
  "greedy-arrays": true,
  "nargs-eats-options": false,
  "set-placeholder-key": false,
  "unknown-options-as-args": false,
};
function looksLikeNumber(value) {
  if (typeof value === "number") return true;
  return (
    typeof value === "string" &&
    !/^0\d/.test(value) &&
    /^(?:0[xX][\da-fA-F]+|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)$/.test(value)
  );
}
function numeric(text) {
  if (!looksLikeNumber(text)) return text;
  const n = Number(text);
  return Number.isSafeInteger(Math.trunc(n)) ? n : text;
}
function camelCase(text) {
  const source = text === text.toUpperCase() ? text.toLowerCase() : text;
  return source
    .replace(/^-+/, "")
    .replace(/[-_]+([^_-]|$)/g, (_, ch) => ch.toUpperCase());
}
function decamelize(text, join = "-") {
  return text.replace(/[A-Z]/g, (ch, i) => (i ? join + ch.toLowerCase() : ch));
}

function words(command) {
  if (Array.isArray(command)) return command;
  if (typeof command !== "string")
    throw new TypeError("Expected command text or an argument vector");
  const result = [];
  let quote = "",
    word = "";
  for (const ch of command) {
    if (!quote && /\s/.test(ch)) {
      if (word) result.push(word);
      word = "";
    } else {
      if (quote === ch) quote = "";
      else if (!quote && (ch === "'" || ch === '"')) quote = ch;
      word += ch;
    }
  }
  if (word) result.push(word);
  return result;
}
function unquote(s) {
  const c = s[0];
  return s.length > 1 && (c === '"' || c === "'") && s.at(-1) === c
    ? s.slice(1, -1)
    : s;
}
const list = (value) =>
  value == null ? [] : Array.isArray(value) ? value : [value];
function checkName(name) {
  if (name === "__proto__" || name === "prototype" || name === "constructor")
    throw new TypeError("Reserved option name: " + name);
}
function detailed(command, options = {}) {
  const args = words(command);
  const configuration = { ...defaults, ...options.configuration };
  const argv = { _: [] },
    aliases = {},
    newAliases = {},
    defaulted = {};
  const booleans = new Set(list(options.boolean)),
    strings = new Set(list(options.string)),
    numbers = new Set(list(options.number));
  const paths = new Set(list(options.normalize));
  const expand = configuration["camel-case-expansion"];
  const groups = new Map();
  function group(name, members = [], dynamic = false) {
    const names = new Set([name, ...members]);
    for (const item of names) {
      checkName(item);
      for (const linked of groups.get(item) ?? []) names.add(linked);
      if (!expand) continue;
      const pair = item.includes("-") ? camelCase(item) : decamelize(item);
      if (pair && pair !== item && !names.has(pair)) {
        names.add(pair);
        newAliases[pair] = true;
        if (dynamic) newAliases[item] = true;
      }
    }
    const family = Array.from(names);
    for (const item of family) {
      groups.set(item, family);
      aliases[item] = family.filter((other) => other !== item);
    }
    return family;
  }
  for (const [name, members] of Object.entries(options.alias ?? {}))
    group(name, list(members));
  for (const source of [options.key, options.default]) {
    if (source)
      for (const name of Object.keys(source))
        if (!groups.has(name)) group(name);
  }
  const matches = (name, set) =>
    set.has(name) || !!groups.get(name)?.some((n) => set.has(n));
  const split = configuration["dot-notation"];
  function assign(name, value, replace) {
    const parts = split && name.includes(".") ? name.split(".") : [name];
    for (const key of parts) checkName(key);
    let holder = argv;
    for (const key of parts.slice(0, -1)) {
      if (
        !Object.hasOwn(holder, key) ||
        typeof holder[key] !== "object" ||
        Array.isArray(holder[key]) ||
        !holder[key]
      )
        holder[key] = {};
      holder = holder[key];
    }
    const field = parts.at(-1);
    if (paths.has(name) || matches(name, paths)) {
      // One accessor per spelling. Repeated options and later assignments
      // reuse the same normalization path.
      if (!Object.hasOwn(holder, field)) {
        let current;
        Object.defineProperty(holder, field, {
          enumerable: true,
          configurable: true,
          get() {
            return current;
          },
          set(next) {
            current = typeof next === "string" ? normalize(next) : next;
          },
        });
      }
    } else if (
      !replace &&
      configuration["duplicate-arguments-array"] &&
      Object.hasOwn(holder, field)
    ) {
      const old = holder[field];
      if (Array.isArray(old)) {
        old.push(value);
        return;
      }
      value = [old, value];
    }
    holder[field] = value;
  }

  let i = 0;
  function flag(name, attached, forced) {
    if (!name) return;
    const names =
      groups.get(name) ??
      (expand && name.includes("-") ? group(name, [], true) : [name]);
    const bool = matches(name, booleans),
      str = matches(name, strings),
      number = matches(name, numbers);
    let value = attached;
    if (value === undefined && !forced) {
      const next = args[i];
      if (
        next !== undefined &&
        (bool
          ? next === "true" || next === "false"
          : !next.startsWith("-") || looksLikeNumber(next))
      ) {
        value = next;
        i++;
      }
    }
    if (value === undefined) value = str ? "" : number ? undefined : true;
    if (typeof value === "string") {
      if (attached !== undefined || typeof command === "string")
        value = unquote(value);
      if (bool) value = value === "true";
      else if (number) value = Number(value);
      else if (!str && configuration["parse-numbers"]) value = numeric(value);
    }
    for (const k of names) assign(k, value, bool);
  }
  function rest(start) {
    if (start === args.length) return;
    if (configuration["populate--"]) argv["--"] = args.slice(start);
    else argv._.push(...args.slice(start));
  }
  while (i < args.length) {
    const token = args[i++];
    if (token === "--") {
      rest(i);
      break;
    }
    if (token === "-" || !token.startsWith("-") || looksLikeNumber(token)) {
      if (configuration["halt-at-non-option"]) {
        rest(i - 1);
        break;
      }
      argv._.push(
        configuration["parse-numbers"] &&
          configuration["parse-positional-numbers"]
          ? numeric(token)
          : token,
      );
      continue;
    }
    const long = token.startsWith("--");
    const mark = token.indexOf("=");
    const key = token.slice(long ? 2 : 1, mark < 0 ? undefined : mark);
    const inline = mark < 0 ? undefined : token.slice(mark + 1);
    const negative = configuration["negation-prefix"];
    if (
      long &&
      inline === undefined &&
      configuration["boolean-negation"] &&
      key.startsWith(negative)
    ) {
      flag(key.slice(negative.length), false);
    } else if (
      long ||
      !configuration["short-option-groups"] ||
      key.length <= 1
    ) {
      flag(key, inline);
    } else {
      for (let j = 0; j < key.length; j++) {
        const suffix = key.slice(j + 1);
        if (!suffix) {
          flag(key[j], inline);
          break;
        }
        if (looksLikeNumber(suffix) && !matches(key[j], booleans)) {
          flag(key[j], suffix);
          break;
        }
        flag(key[j], undefined, true);
      }
    }
  }
  for (const [key, value] of Object.entries(options.default ?? {})) {
    if (!Object.hasOwn(argv, key)) {
      for (const k of groups.get(key) ?? [key]) assign(k, value, true);
      defaulted[key] = true;
    }
  }
  if (configuration["strip-dashed"])
    for (const name of Object.keys(argv))
      if (name !== "--" && name.includes("-")) delete argv[name];
  if (configuration["strip-aliased"])
    for (const names of Object.values(options.alias ?? {}))
      for (const name of list(names)) delete argv[name];
  return { argv, aliases, newAliases, defaulted, configuration, error: null };
}

function parse(input, options) {
  return detailed(input, options).argv;
}
module.exports = Object.assign(parse, {
  detailed,
  camelCase,
  decamelize,
  looksLikeNumber,
});
