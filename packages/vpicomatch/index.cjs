"use strict";
const { Minimatch, GLOBSTAR } = require("vminimatch");
const { scan, prefix } = require("./scan.cjs");

// Outside a character class Picomatch treats a bare parenthesis group as
// alternatives. Keep escaped route directories literal.
function groups(pattern) {
  let output = "",
    inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "\\") {
      output += pattern.slice(i, i + 2);
      i++;
      continue;
    }
    if (ch === "[") inClass = true;
    if (ch === "]") inClass = false;
    if (!inClass && ch === "(" && !"+@?!*".includes(pattern[i - 1]))
      output += "@";
    output += ch;
  }
  return output;
}
function visible(name, dot) {
  return name[0] !== "." || (dot && name !== "." && name !== "..");
}
function tokenMatches(test, name) {
  return typeof test === "string" ? test === name : test.test(name);
}
// A globstar may consume zero components, even at the end of a row. A
// later globstar supersedes earlier retries. Never recurse on path depth.
function rowMatches(row, parts, dot, requireSlash) {
  let next = 0,
    part = 0,
    star = -1,
    checkpoint = 0,
    budget = 2_000_000;
  while (part < parts.length) {
    if (--budget < 0) throw new RangeError("Path matching work limit reached");
    if (row[next] === GLOBSTAR) {
      star = next++;
      checkpoint = part;
    } else if (next < row.length && tokenMatches(row[next], parts[part])) {
      next++;
      part++;
    } else if (
      star >= 0 &&
      checkpoint < parts.length &&
      visible(parts[checkpoint], dot)
    ) {
      next = star + 1;
      part = ++checkpoint;
    } else return false;
  }
  if (requireSlash && next === row.length - 1 && row[next] === GLOBSTAR)
    return false;
  while (row[next] === GLOBSTAR) next++;
  return next === row.length;
}
// Rollup constructs a fresh filter for each module ID. Retain just its last
// short, dot-only predicate. Never retain option objects or user callbacks.
let last;
function compile(glob, opts) {
  if (
    typeof glob === "string" &&
    glob.length <= 512 &&
    Object.keys(opts).every((key) => key === "dot")
  ) {
    const dot = !!opts.dot;
    if (last && last.glob === glob && last.dot === dot) return last.test;
    const test = build(glob, opts);
    last = { glob, dot, test };
    return test;
  }
  return build(glob, opts);
}
function build(glob, opts) {
  if (typeof glob !== "string" || !glob.length)
    throw new TypeError("Expected a non-empty pattern");
  if (glob.length > Math.min(65536, opts.maxLength ?? 65536))
    throw new RangeError("Pattern exceeds length limit");
  const { start, prefix: head } = prefix(glob, opts);
  const negate =
    (head.endsWith("./") ? head.length - 2 : head.length) % 2 === 1;
  const pattern = glob.slice(start);
  const dot = !!opts.dot,
    noext = opts.noextglob || opts.noext;
  const slash =
    !opts.strictSlashes &&
    (pattern.endsWith("]") ||
      (pattern.endsWith("*") &&
        (pattern.includes("/") ||
          pattern.startsWith("*") ||
          pattern.includes("]"))) ||
      (!negate && /^(?:\*\*\/)?\*\.[\w.-]+$/.test(pattern)));
  const requireSlash = pattern.endsWith("*/**") && !pattern.endsWith("**/**");
  let test;
  if (!/[?*()[\]{}\\]/.test(pattern)) {
    const expected = opts.nocase ? pattern.toLowerCase() : pattern;
    test = opts.nocase
      ? (value) => value.toLowerCase() === expected
      : (value) => value === expected;
  } else if (!opts.noglobstar && (pattern === "**" || pattern === "**/*")) {
    test = dot
      ? (value) => !/(?:^|\/)\.{1,2}(?:\/|$)/.test(value)
      : (value) => !/(?:^|\/)\./.test(value);
  } else {
    const matcher = new Minimatch(noext ? pattern : groups(pattern), {
      platform: "linux",
      nocomment: true,
      nonegate: true,
      nocase: opts.nocase,
      nobrace: opts.nobrace,
      noext,
      noglobstar: opts.noglobstar,
      dot,
      preserveMultipleSlashes: true,
      optimizationLevel: 0,
    });
    const rows = matcher.set;
    // Negative extglobs can explicitly consume a leading dot while an
    // adjacent globstar still needs to respect the dot option.
    if (!dot && !noext && pattern.includes("!(")) {
      const extended = new Minimatch("", {
        dot: true,
        nocase: opts.nocase,
        platform: "linux",
      });
      for (const row of rows)
        for (let i = 0; i < row.length; i++) {
          const raw = row[i]?.pattern;
          if (raw?.startsWith("!(")) row[i] = extended.parse(raw);
        }
    }
    // A fixed directory and a single globstar allow checking the filename
    // without allocating the whole split path for every extension.
    const first = rows[0] || [];
    const star = first.length - 2;
    if (
      star >= 0 &&
      first.slice(0, star).every((x) => typeof x === "string") &&
      rows.every(
        (row) =>
          row.length === first.length &&
          row[star] === GLOBSTAR &&
          row[star + 1] !== GLOBSTAR &&
          row.slice(0, star).every((x, i) => x === first[i]),
      )
    ) {
      const root = star ? first.slice(0, star).join("/") + "/" : "";
      const leaves = rows.map((row) => row[star + 1]);
      const hidden = dot ? /(?:^|\/)\.{1,2}\// : /(?:^|\/)\.[^/]*\//;
      test = (value) => {
        if (root) {
          if (!value.startsWith(root)) return false;
          value = value.slice(root.length);
        }
        if (slash && value.endsWith("/")) value = value.slice(0, -1);
        const last = value.lastIndexOf("/");
        if (last >= 0 && hidden.test(value)) return false;
        const leaf = value.slice(last + 1);
        for (const item of leaves) if (tokenMatches(item, leaf)) return true;
        return false;
      };
    } else
      test = (value) => {
        if (slash && !pattern.endsWith("/**") && value.endsWith("/"))
          value = value.slice(0, -1);
        const parts = value.split("/");
        for (const row of rows)
          if (rowMatches(row, parts, dot, requireSlash)) return true;
        return false;
      };
  }
  const basename = opts.basename || opts.matchBase;
  return (value) => {
    if (value === glob) return true;
    if (basename) value = value.slice(value.lastIndexOf("/") + 1);
    return test(value) !== negate;
  };
}
function picomatch(pattern, options = {}) {
  const opts = { ...options };
  const patterns = Array.isArray(pattern) ? pattern : [pattern];
  const tests = patterns.map((glob) => compile(glob, opts));
  const ignore =
    opts.ignore &&
    picomatch(opts.ignore, { ...opts, ignore: undefined, format: undefined });
  const format =
    opts.format ||
    ((opts.windows ?? process.platform === "win32")
      ? (path) => path.replaceAll("\\", "/")
      : null);
  return (input) => {
    if (typeof input !== "string") throw new TypeError("Expected a file path");
    if (input === "") return false;
    const value = format ? format(input) : input;
    for (const predicate of tests)
      if (predicate(value)) return !ignore || !ignore(value);
    return false;
  };
}
picomatch.scan = scan;
picomatch.isMatch = (name, pattern, opts) => picomatch(pattern, opts)(name);
picomatch.matchBase = (name, pattern, opts) =>
  picomatch(pattern, { ...opts, basename: true })(name);
module.exports = picomatch;
