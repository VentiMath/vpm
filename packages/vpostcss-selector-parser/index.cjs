"use strict";
const { List, Token, limit } = require("./tree.cjs");

const space = (c) =>
  c === " " || c === "\n" || c === "\t" || c === "\r" || c === "\f";
const hex = (c) =>
  (c >= "0" && c <= "9") || (c >= "a" && c <= "f") || (c >= "A" && c <= "F");
const combinator = (s, i) =>
  s[i] === ">" || s[i] === "~" || s[i] === "+" || s.startsWith("||", i);

function fail(reason, index) {
  throw new SyntaxError(reason + " at offset " + index);
}

// Skip an entire CSS escape, including the optional separator after hex digits.
// A quoted comma, colon or closing bracket must never split a selector.
function escapedEnd(s, start) {
  let i = start + 1;
  if (i === s.length) fail("Incomplete escape", start);
  if (!hex(s[i])) return i + (s.startsWith("\r\n", i) ? 2 : 1);
  while (i < start + 7 && hex(s[i])) i++;
  if (space(s[i])) i += s.startsWith("\r\n", i) ? 2 : 1;
  return i;
}
function decoded(s) {
  if (!s.includes("\\")) return s;
  return s.replace(
    /\\([a-fA-F0-9]{1,6})(?:\r\n|[ \t\r\n\f])?|\\(\r\n|[\s\S])/g,
    (_, digits, other) => {
      if (!digits) return /[\n\r\f]/.test(other) ? "" : other;
      const n = parseInt(digits, 16);
      return n === 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)
        ? "\ufffd"
        : String.fromCodePoint(n);
    },
  );
}
function quoteEnd(s, start) {
  for (let i = start + 1; i < s.length; ) {
    if (s[i] === s[start]) return i + 1;
    i = s[i] === "\\" ? escapedEnd(s, i) : i + 1;
  }
  fail("Unclosed string", start);
}
function nameEnd(s, i) {
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") i = escapedEnd(s, i);
    else if (
      c === "-" ||
      c === "_" ||
      (c >= "a" && c <= "z") ||
      (c >= "A" && c <= "Z") ||
      (c >= "0" && c <= "9") ||
      s.charCodeAt(i) >= 128
    )
      i++;
    else break;
  }
  return i;
}

function attribute(s, start) {
  let i = start + 1;
  function skip() {
    while (space(s[i])) i++;
  }
  skip();
  const begin = i;
  i = nameEnd(s, i);
  if (i === begin) fail("Expected attribute name", i);
  const key = decoded(s.slice(begin, i));
  skip();
  let operator, value, quoteMark, insensitive;
  if (s[i] !== "]") {
    const op = i;
    if ("~|^$*".includes(s[i])) i++;
    if (s[i] !== "=") fail("Expected attribute operator", i);
    operator = s.slice(op, ++i);
    skip();
    const a = i;
    if (s[i] === "'" || s[i] === '"') {
      quoteMark = s[i];
      i = quoteEnd(s, i);
      value = decoded(s.slice(a + 1, i - 1));
    } else {
      i = nameEnd(s, i);
      if (i === a) fail("Expected attribute value", i);
      value = decoded(s.slice(a, i));
      quoteMark = null;
    }
    skip();
    if (/[is]/i.test(s[i] || "")) {
      insensitive = s[i++].toLowerCase() === "i";
      skip();
    }
  }
  if (s[i] !== "]") fail("Expected closing bracket", i);
  const token = new Token("attribute", value, start, s.slice(start, i + 1));
  Object.assign(token, { attribute: key, operator, quoteMark, insensitive });
  return token;
}

// Fresh tokens have no parent, so parsing never needs the ownership checks
// used for moving a node in a previously built tree.
function add(parent, node) {
  parent.nodes.push(node);
  node.parent = parent;
  return node;
}
function parse(s, options) {
  if (typeof s !== "string") throw new TypeError("Expected a selector string");
  if (s.length > limit(options?.maxInputLength, Infinity))
    throw new RangeError("Selector input length exceeded");
  if (options?.lossless === false)
    throw new TypeError("Only lossless selector parsing is supported");
  const maxDepth = limit(options?.maxNestingDepth, 256);
  const root = new List("root");
  let group = add(root, new List("selector", undefined, 0));
  let i = 0,
    depth = 0;
  while (i < s.length) {
    const gap = i;
    while (space(s[i])) i++;
    const c = s[i],
      start = i;
    let before = s.slice(gap, i);
    if (i === s.length || c === "," || c === ")") {
      if (before) {
        if (group.last) group.last.spaces.after += before;
        else add(group, new Token("string", before, gap));
      }
      if (i === s.length) break;
      if (c === ",") {
        if (++i === s.length) group.parent.trailingComma = true;
        else group = add(group.parent, new List("selector", undefined, i));
      } else {
        if (!depth) fail("Unexpected closing parenthesis", i);
        group = group.parent.parent;
        i++;
        depth--;
      }
      continue;
    }
    if (combinator(s, i)) {
      const op = s.slice(i, i + (c === "|" ? 2 : 1));
      i += op.length;
      const end = i;
      while (space(s[i])) i++;
      const token = add(group, new Token("combinator", op, start));
      token.spaces.before = before;
      token.spaces.after = s.slice(end, i);
      continue;
    }
    if (before && group.length) {
      const token = add(
        group,
        new Token("combinator", " ", gap, before.slice(-1)),
      );
      token.spaces.before = before.slice(0, -1);
      before = "";
    }
    let part;
    if (c === ":") {
      const begin = i + (s[i + 1] === ":" ? 2 : 1);
      i = nameEnd(s, begin);
      if (i === begin) fail("Expected pseudo name", start);
      part = add(group, new List("pseudo", s.slice(start, i), start));
      if (s[i] === "(") {
        if (++depth > maxDepth)
          throw new RangeError("Selector nesting depth exceeded");
        group = add(part, new List("selector", undefined, ++i));
      }
    } else if (c === "[") {
      part = add(group, attribute(s, i));
      i += part.spelling.length;
    } else if (c === "*" || c === "&") {
      part = add(group, new Token(c === "*" ? "universal" : "nesting", c, i++));
    } else if (c === '"' || c === "'") {
      i = quoteEnd(s, i);
      part = add(group, new Token("string", s.slice(start, i), start));
    } else if (s.startsWith("/*", i)) {
      const end = s.indexOf("*/", i + 2);
      if (end < 0) fail("Unclosed comment", i);
      i = end + 2;
      part = add(group, new Token("comment", s.slice(start, i), start));
    } else {
      const type = c === "." ? "class" : c === "#" ? "id" : "tag";
      const begin = type === "tag" ? i : i + 1;
      i = nameEnd(s, begin);
      if (i === begin) fail("Expected selector name", start);
      part = add(
        group,
        new Token(type, decoded(s.slice(begin, i)), start, s.slice(start, i)),
      );
    }
    part.spaces.before = before;
  }
  if (depth) fail("Unclosed pseudo function", s.length);
  return root;
}

function parser(transform, defaults) {
  function settings(options) {
    return defaults && options
      ? { ...defaults, ...options }
      : options || defaults;
  }
  function astSync(input, options) {
    const root = parse(input, settings(options));
    if (transform) {
      const result = transform(root);
      if (typeof result?.then === "function")
        throw new TypeError("Expected synchronous transform");
    }
    return root;
  }
  return {
    astSync,
    processSync: (s, opts) => astSync(s, opts).toString(settings(opts)),
  };
}
function branch(type, options) {
  if (type === "pseudo" && typeof options?.value !== "string")
    throw new TypeError("Expected pseudo name");
  const result = new List(type, options?.value);
  if (options?.nodes)
    for (const node of [...options.nodes]) result.append(node);
  return result;
}
parser.root = (opts) => branch("root", opts);
parser.selector = (opts) => branch("selector", opts);
parser.pseudo = (opts) => branch("pseudo", opts);
module.exports = parser;
