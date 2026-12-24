"use strict";
function prefix(input, options) {
  let i = 0;
  if (!options.nonegate) while (input[i] === "!" && input[i + 1] !== "(") i++;
  const negated = i > 0;
  if (input.startsWith("./", i)) i += 2;
  return { start: i, negated, prefix: input.slice(0, i) };
}

// Keep slashes inside brace alternatives and groups out of the directory base.
function scan(input, options = {}) {
  if (typeof input !== "string") throw new TypeError("Expected a glob string");
  const info = prefix(input, options),
    { start } = info;
  const full = options.parts || options.scanToEnd;
  const slashes = [],
    parts = [];
  let boundary = start,
    magic = -1,
    isBrace = false,
    isBracket = false,
    isExtglob = false,
    isGlobstar = false;
  let brace = 0,
    paren = 0,
    square = false;
  if (start && input[start - 1] === "/") slashes.push(start - 1);
  for (let i = start; i < input.length; i++) {
    const c = input[i],
      next = input[i + 1];
    if (c === "\\") {
      i++;
      continue;
    }
    if (square) {
      if (c === "]") {
        square = false;
        isBracket = true;
      } else continue;
    } else if (c === "[") {
      square = true;
      continue;
    } else if (c === "{") {
      brace++;
      isBrace = true;
      continue;
    } else if (brace) {
      if (c === "}") brace--;
      if (c !== "," && !(c === "." && next === ".")) continue;
    } else if (c === "(") {
      paren++;
      if ("?*+@!".includes(input[i - 1])) isExtglob = true;
    } else if (c === ")" && paren) {
      paren--;
      continue;
    } else if (c === "/" && !paren) {
      slashes.push(i);
      parts.push(input.slice(boundary, i));
      boundary = i + 1;
      continue;
    } else if (next === "(" && "?*+@!".includes(c) && !options.noext) {
      isExtglob = true;
    } else if (c === "*") {
      if (full && next === "*") isGlobstar = true;
    } else if (c !== "?") continue;
    if (magic < 0) magic = boundary;
    if (!full) break;
  }
  const baseEnd =
    magic < 0
      ? input.length
      : magic === start + 1 && input[start] === "/"
        ? magic
        : Math.max(start, magic - 1);
  const result = {
    prefix: info.prefix,
    start,
    negated: info.negated,
    input,
    base: input.slice(start, baseEnd),
    glob: magic < 0 ? "" : input.slice(magic),
    isBrace,
    isBracket,
    isGlob: magic >= 0,
    isExtglob,
    isGlobstar,
    negatedExtglob: input.startsWith("!(", start),
  };
  if (options.unescape) {
    result.base = result.base.replace(/\\(.)/g, "$1");
    result.glob = result.glob.replace(/\\(.)/g, "$1");
  }
  if (options.parts) {
    parts.push(input.slice(boundary));
    result.parts = parts;
    result.slashes = slashes;
  }
  return result;
}
module.exports = { prefix, scan };
