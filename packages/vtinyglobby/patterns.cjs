"use strict";
const pm = require("vpicomatch");
const path = require("node:path");
const win = path.sep === "\\";
const slash = win ? (s) => s.replaceAll("\\", "/") : (s) => s;
function escapePath(input) {
  let text = "";
  for (let i = 0; i < input.length; i++) {
    const c = input[i],
      next = input[i + 1];
    if (c === "\\" && !win && next && "!@+*?(){}[]|".includes(next)) {
      text += c + next;
      i++;
      continue;
    }
    if (
      "*?(){}[]|".includes(c) ||
      (!win && c === "\\") ||
      (c === "!" && i === 0) ||
      (next === "(" && "@+!".includes(c))
    )
      text += "\\";
    text += c;
  }
  return text;
}
function convertPathToPattern(input) {
  return escapePath(slash(input));
}
function isDynamicPattern(input, options) {
  const info = pm.scan(input);
  return (
    options?.caseSensitiveMatch === false ||
    info.isGlob ||
    info.negated ||
    input.startsWith("./!")
  );
}
const unquote = (s) => s.replace(/\\(.)/g, "$1");
function normalize(spec, cwd) {
  if (typeof spec !== "string") throw new TypeError("Expected a string glob");
  if (spec.length > 65536) throw new RangeError("Glob is too long");
  // Vite passes absolute patterns with escaped directory names and a
  // different cwd per transformation. Match in the caller's coordinates.
  if (path.isAbsolute(spec)) {
    const prefix = convertPathToPattern(cwd);
    if (spec === prefix) return ".";
    if (spec.startsWith(prefix + "/")) spec = spec.slice(prefix.length + 1);
    else spec = slash(path.relative(cwd, spec)) || ".";
  }
  return path.posix.normalize(spec).replace(/\/$/, "") || ".";
}
function list(value) {
  return Array.isArray(value) ? value : [value];
}
function plan(patterns, options, cwd) {
  const include = [],
    exclude = [];
  const matchOptions = {
    dot: !!options.dot,
    nocase: options.caseSensitiveMatch === false,
    nonegate: true,
    nobrace: options.braceExpansion === false,
    noext: options.extglob === false,
    noglobstar: options.globstar === false,
  };
  function add(spec, negative) {
    if (spec === "") return;
    const raw = normalize(spec, cwd);
    const expand = options.expandDirectories !== false;
    const pattern = raw === "." && expand ? "**" : raw;
    const { base, isGlob } = pm.scan(pattern, { nonegate: true });
    const fixed = isGlob ? base : path.posix.dirname(pattern);
    const parts = fixed && fixed !== "." ? unquote(fixed).split("/") : [];
    if (matchOptions.nocase)
      while (parts.length && parts.at(-1) !== "..") parts.pop();
    // A trailing wildcard selects children at that level. Other selectors
    // may also select a directory tree, including a literal directory.
    const recursive = expand && !pattern.endsWith("*");
    const testPattern = recursive ? pattern + "/**" : pattern;
    const optionalFirst =
      !recursive && matchOptions.noglobstar && pattern.startsWith("**/");
    const test = pm(
      optionalFirst ? [testPattern, testPattern.slice(3)] : testPattern,
      matchOptions,
    );
    if (negative) exclude.push(test);
    else include.push({ test, parts, pattern, recursive });
  }
  for (const item of list(patterns)) {
    if (typeof item !== "string") throw new TypeError("Expected a string glob");
    if (item.startsWith("!") && !item.startsWith("!("))
      add(item.slice(1), true);
    else add(item, false);
  }
  if (!include.length) return;
  for (const item of list(options.ignore ?? [])) add(item, true);
  const common = include[0].parts.slice();
  for (const item of include) {
    let i = 0;
    while (i < common.length && common[i] === item.parts[i]) i++;
    common.length = i;
  }
  const base = path.resolve(cwd, common.join("/"));
  const prefix = slash(path.relative(cwd, base));
  const depth = options.deep == null ? Infinity : Math.round(options.deep);
  const steps = common.filter((s) => s !== "..").length;
  const denied = (value) => exclude.some((test) => test(value));
  // Do not skip a hidden parent that a more specific pattern names.
  let walkDepth = 0;
  const routes = include.map(({ parts, pattern, recursive }) => {
    const staticDir = parts.join("/");
    const count = pattern.split("/").length;
    const nested = recursive || pattern.includes("**") || /[{(]/.test(pattern);
    walkDepth = Math.max(walkDepth, nested ? Infinity : count - 1);
    return (value) => {
      if (
        staticDir &&
        value !== staticDir &&
        !value.startsWith(staticDir + "/") &&
        !staticDir.startsWith(value + "/")
      )
        return false;
      if (!nested && value.split("/").length > count) return false;
      return (
        matchOptions.dot ||
        !/(?:^|\/)\.[^./]/.test(value) ||
        pattern.includes("/.") ||
        pattern.startsWith(".") ||
        pattern.includes("!(")
      );
    };
  });
  return {
    base,
    prefix,
    maxDepth: Math.min(depth, walkDepth) - steps,
    accept: (value) =>
      (value !== "." || include.some((i) => i.pattern === ".")) &&
      include.some((i) => i.test(value)) &&
      !denied(value),
    prune: (value) =>
      denied(value) || !routes.some((allowed) => allowed(value)),
  };
}
module.exports = {
  plan,
  slash,
  escapePath,
  isDynamicPattern,
  convertPathToPattern,
};
