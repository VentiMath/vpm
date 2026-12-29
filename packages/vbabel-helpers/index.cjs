"use strict";
const bodies = require("./runtime.cjs");
const list = Object.freeze(Object.keys(bodies).sort());
// These version floors describe when callers can request a named helper.
// The implementations here target current JS runtimes.
const since = Object.create(null);
function introduced(version, names) {
  for (const name of names.split(" ")) since[name] = version;
}
introduced("7.1.5", "toPrimitive toPropertyKey");
introduced("7.5.0", "objectSpread2");
introduced("7.12.13", "writeOnlyError");
introduced("7.14.0", "interopRequireWildcard");
introduced(
  "7.14.1",
  "checkPrivateRedeclaration classPrivateFieldInitSpec classPrivateMethodInitSpec",
);
introduced("7.20.5", "checkInRHS");
introduced(
  "7.24.0",
  "assertClassBrand classPrivateFieldGet2 classPrivateFieldSet2 classPrivateGetter classPrivateSetter toSetter",
);
introduced("7.25.0", "superPropGet superPropSet");
introduced("7.27.0", "tsRewriteRelativeImportExtensions");
function check(name) {
  if (!Object.hasOwn(bodies, name)) {
    throw Object.assign(new ReferenceError("Unknown helper " + name), {
      code: "BABEL_HELPER_UNKNOWN",
      helper: name,
    });
  }
}
function minVersion(name) {
  check(name);
  return since[name] || "7.0.0-beta.0";
}
function isInternal(name) {
  if (Object.hasOwn(bodies, name)) return false;
}
function binding(name) {
  switch (name) {
    case "toPrimitive":
    case "toPropertyKey":
    case "tsRewriteRelativeImportExtensions":
      return name;
    case "classPrivateFieldLooseKey":
      return "_classPrivateFieldKey";
    case "classPrivateFieldLooseBase":
      return "_classPrivateFieldBase";
    default:
      return "_" + name;
  }
}
const builtin = new Set([
  "Object",
  "WeakMap",
  "TypeError",
  "Reflect",
  "Symbol",
  "Number",
  "String",
]);
const cache = new Map();
const ignore = new Set([
  "start",
  "end",
  "range",
  "loc",
  "extra",
  "comments",
  "tokens",
  "errors",
]);
function id(name) {
  return { type: "Identifier", name };
}
function isKey(node, field) {
  return (
    !node.computed &&
    ((node.type === "MemberExpression" && field === "property") ||
      (node.type === "ObjectProperty" && field === "key"))
  );
}
function template(name) {
  check(name);
  if (cache.has(name)) return cache.get(name);
  const { parse } = require("vbabel-parser");
  const ast = parse(bodies[name], { sourceType: "script" }).program;
  const symbol = ast.body[0].id.name;
  const locals = new Set(),
    globals = new Set(),
    imports = new Set();
  // Our templates use explicit object keys, named local variables, no
  // reassignment of the exported function and no free user identifiers.
  function prepare(n, fixed = false) {
    if (!n || typeof n !== "object") return n;
    if (Array.isArray(n)) return n.map((x) => prepare(x));
    const data = {};
    if (n.type === "Identifier" && !fixed) {
      const key = n.name;
      if (builtin.has(key)) globals.add(key);
      else if (symbol !== key && Object.hasOwn(bodies, key)) imports.add(key);
      else if (key !== "arguments" && key !== symbol) locals.add(key);
    }
    for (const key of Object.keys(n)) {
      if (!ignore.has(key)) data[key] = prepare(n[key], isKey(n, key));
    }
    return data;
  }
  const program = prepare(ast);
  const entry = {
    program,
    symbol,
    locals,
    globals: [...globals],
    deps: Object.freeze([...imports]),
  };
  cache.set(name, entry);
  return entry;
}
function getDependencies(name) {
  return template(name).deps;
}
function reserve(expr, names) {
  if (!expr || typeof expr !== "object") return;
  if (expr.type === "Identifier") names.add(expr.name);
  else
    for (const field of Object.keys(expr)) {
      if (!ignore.has(field) && !isKey(expr, field))
        reserve(expr[field], names);
    }
}
function get(name, getDependency, bindingName, localBindings = [], adjustAst) {
  const { program, symbol, locals, globals, deps } = template(name);
  const exportName = bindingName ?? binding(name);
  const reserved = new Set(localBindings);
  reserved.add(exportName);
  const replacements = Object.create(null);
  replacements[symbol] = id(exportName);
  for (const dep of deps) {
    const expr = getDependency?.(dep) ?? id(dep);
    if (!expr?.type) throw new TypeError("Expected an expression for " + dep);
    reserve(expr, reserved);
    replacements[dep] = expr;
  }
  for (const key of locals) {
    if (!reserved.has(key)) continue;
    let fresh = "_" + key;
    while (reserved.has(fresh) || locals.has(fresh)) fresh = "_" + fresh;
    reserved.add(fresh);
    replacements[key] = id(fresh);
  }
  // Rebuild the mutable tree on each request. Dependency expressions belong
  // to the caller and must not themselves be subject to template renames.
  function expand(n, fixed = false) {
    if (!n || typeof n !== "object") return n;
    if (Array.isArray(n)) return n.map((x) => expand(x));
    if (n.type === "Identifier") {
      const mapped = !fixed && replacements[n.name];
      if (mapped)
        return mapped.type === "Identifier"
          ? id(mapped.name)
          : structuredClone(mapped);
      return id(n.name);
    }
    const out = {};
    for (const k in n) out[k] = expand(n[k], isKey(n, k));
    return out;
  }
  const ast = expand(program);
  if (adjustAst)
    adjustAst(ast, exportName, () => {
      /* No template reassigns its exported binding. */
    });
  return { nodes: ast.body, globals: globals.slice() };
}
exports.get = get;
exports.default = get;
exports.list = list;
exports.minVersion = minVersion;
exports.isInternal = isInternal;
exports.getDependencies = getDependencies;
