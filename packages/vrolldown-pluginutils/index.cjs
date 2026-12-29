"use strict";

// Rolldown consumes these records at the native hook boundary. Keep regexes
// intact so the bundler can choose its own fast matcher.
function and(...args) {
  if (!args.length)
    throw new Error("A conjunction requires at least one condition");
  return { kind: "and", args };
}
function or(...args) {
  if (!args.length)
    throw new Error("A disjunction requires at least one condition");
  return { kind: "or", args };
}
const not = (expr) => ({ kind: "not", expr });
const id = (pattern, params = { cleanUrl: false }) => ({
  kind: "id",
  pattern,
  params,
});
const importerId = (pattern, params = { cleanUrl: false }) => ({
  kind: "importerId",
  pattern,
  params,
});
const code = (pattern) => ({ kind: "code", pattern });
const moduleType = (pattern) => ({ kind: "moduleType", pattern });
const query = (key, pattern) => ({ kind: "query", key, pattern });
const queries = (fields) =>
  and(...Object.keys(fields).map((key) => query(key, fields[key])));
const include = (expr) => ({ kind: "include", expr });
const exclude = (expr) => ({ kind: "exclude", expr });

function quote(value) {
  if (!/[\\^$.*+?()[\]{}|]/.test(value)) return value;
  return value.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
}
const exactRegex = (value, flags) =>
  new RegExp("^" + quote(value) + "$", flags);
const prefixRegex = (value, flags) => new RegExp("^" + quote(value), flags);
const wordRegex = (value, flags) =>
  new RegExp("\\b" + quote(value) + "\\b", flags);

function allowQuery(pattern) {
  if (typeof pattern === "string") return pattern + "{?*,}";
  // Only an unescaped dollar outside a character class ends a branch.
  // Unicode sets allow nested brackets. Plain character classes do not.
  const source = pattern.source;
  let copyFrom = 0,
    depth = 0,
    expanded = "";
  for (let i = 0; i < source.length; i++) {
    switch (source[i]) {
      case "\\":
        i++;
        break;
      case "[":
        if (depth === 0 || pattern.unicodeSets) depth++;
        break;
      case "]":
        if (depth) depth--;
        break;
      case "$":
        if (!depth) {
          expanded += source.slice(copyFrom, i) + "(?:\\?.*)?$";
          copyFrom = i + 1;
        }
    }
  }
  return new RegExp(expanded + source.slice(copyFrom), pattern.flags);
}
function makeIdFiltersToMatchWithQuery(input) {
  return Array.isArray(input) ? input.map(allowQuery) : allowQuery(input);
}
function matches(pattern, text) {
  if (typeof pattern === "string") return text === pattern;
  if (!pattern.global && !pattern.sticky) return pattern.test(text);
  // A filter can be shared by many hooks or calls. Do not borrow the
  // caller's lastIndex, even when it is already nonzero or read-only.
  return new RegExp(pattern.source, pattern.flags).test(text);
}
function pathMatch(test, value) {
  if (test.params?.cleanUrl) {
    const cut = value.search(/[?#]/);
    if (cut >= 0) value = value.slice(0, cut);
  }
  return matches(test.pattern, value);
}
function searchParams(path) {
  const start = path.indexOf("?");
  if (start < 0) return new URLSearchParams();
  const end = path.indexOf("#", start);
  return new URLSearchParams(
    path.slice(start + 1, end === -1 ? undefined : end),
  );
}
function requireValue(value, field) {
  if (value === undefined)
    throw new TypeError("Missing " + field + " for hook filter");
  return value;
}
function evaluate(test, ctx) {
  switch (test.kind) {
    case "and":
      for (const part of test.args) if (!evaluate(part, ctx)) return false;
      return true;
    case "or":
      for (const part of test.args) if (evaluate(part, ctx)) return true;
      return false;
    case "not":
      return !evaluate(test.expr, ctx);
    case "moduleType":
      return requireValue(ctx.type, "moduleType") === test.pattern;
    case "id":
      return pathMatch(test, requireValue(ctx.path, "id"));
    case "importerId":
      return ctx.parent !== undefined && pathMatch(test, ctx.parent);
    case "code": {
      const source = requireValue(ctx.source, "code");
      return typeof test.pattern === "string"
        ? source.includes(test.pattern)
        : matches(test.pattern, source);
    }
    case "query": {
      const params = (ctx.params ??= searchParams(
        requireValue(ctx.path, "id"),
      ));
      if (typeof test.pattern === "boolean")
        return params.has(test.key) === test.pattern;
      const value = params.get(test.key);
      return typeof test.pattern === "string"
        ? value === test.pattern
        : matches(test.pattern, value ?? "");
    }
    default:
      throw new TypeError("Unknown filter expression");
  }
}
function exprInterpreter(test, source, path, type, parent) {
  return evaluate(test, { source, path, type, parent });
}
function interpreterImpl(rules, source, path, type, parent) {
  const ctx = { source, path, type, parent };
  let defaultAllow = true;
  for (const rule of rules) {
    const allow = rule.kind === "include";
    if (allow) defaultAllow = false;
    if (evaluate(rule.expr, ctx)) return allow;
  }
  return defaultAllow;
}
function interpreter(rules, source, path, type, parent) {
  return interpreterImpl(
    Array.isArray(rules) ? rules : [rules],
    source,
    path,
    type,
    parent,
  );
}
function filterVitePlugins(plugins) {
  const kept = [],
    pending = [plugins];
  while (pending.length) {
    const entry = pending.pop();
    if (!entry) continue;
    if (Array.isArray(entry)) {
      for (let i = entry.length - 1; i >= 0; i--) pending.push(entry[i]);
      continue;
    }
    if (entry.apply === "serve") continue;
    if (typeof entry.apply === "function") {
      // A predicate may rely on configuration only Vite can provide. In
      // that case leave the final decision to the actual build.
      try {
        if (!entry.apply({}, { command: "build", mode: "production" }))
          continue;
      } catch {}
    }
    kept.push(entry);
  }
  return kept;
}
module.exports = {
  and,
  or,
  not,
  id,
  importerId,
  code,
  moduleType,
  query,
  queries,
  include,
  exclude,
  exactRegex,
  prefixRegex,
  wordRegex,
  makeIdFiltersToMatchWithQuery,
  exprInterpreter,
  interpreterImpl,
  interpreter,
  filterVitePlugins,
};
