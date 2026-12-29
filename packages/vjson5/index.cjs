"use strict";

// Sticky patterns consume tokens at the current offset only.
const space = /\s+/y;
const id = /[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*/uy;
const rest = /[$\u200c\u200d\p{ID_Continue}]+/uy;
const endOfLine = /[\r\n\u2028\u2029]/g;
const digit = /[0-9]/;
const hex = /[a-fA-F0-9]/;
const specials = { b: "\b", n: "\n", r: "\r", f: "\f", t: "\t", v: "\v" };

function field(obj, key, value) {
  Object.defineProperty(obj, key, {
    value,
    configurable: true,
    writable: true,
    enumerable: true,
  });
}
function decode(text) {
  let i = 0;
  function fail() {
    let line = 1,
      start = 0;
    for (let n = 0; n < i; n++) {
      const ch = text[n];
      if (ch === "\n" || ch === "\r" || ch === "\u2028" || ch === "\u2029") {
        if (ch !== "\n" || text[n - 1] !== "\r") line++;
        start = n + 1;
      }
    }
    const column = i - start + 1;
    const detail =
      i >= text.length ? "end of input" : "character '" + text[i] + "'";
    const e = new SyntaxError(
      "JSON5: invalid " + detail + " at " + line + ":" + column,
    );
    e.lineNumber = line;
    e.columnNumber = column;
    throw e;
  }
  function skip() {
    for (;;) {
      space.lastIndex = i;
      if (space.test(text)) i = space.lastIndex;
      if (text[i] !== "/") return;
      if (text[i + 1] === "/") {
        endOfLine.lastIndex = i + 2;
        i = endOfLine.test(text) ? endOfLine.lastIndex : text.length;
      } else if (text[i + 1] === "*") {
        const end = text.indexOf("*/", i + 2);
        if (end < 0) {
          i = text.length;
          fail();
        }
        i = end + 2;
      } else {
        i++;
        fail();
      }
    }
  }
  function escapedCode(size) {
    const start = i;
    for (let end = i + size; i < end; i++)
      if (i >= text.length || !hex.test(text[i])) fail();
    return String.fromCharCode(parseInt(text.slice(start, i), 16));
  }
  function string() {
    const quote = text[i++];
    let start = i,
      result = "";
    while (i < text.length) {
      const ch = text[i];
      if (ch === quote) {
        const value = result + text.slice(start, i);
        i++;
        return value;
      }
      if (ch === "\n" || ch === "\r") fail();
      if (ch !== "\\") {
        i++;
        continue;
      }
      result += text.slice(start, i++);
      if (i >= text.length) fail();
      const esc = text[i];
      if (esc === "u" || esc === "x") {
        i++;
        result += escapedCode(esc === "u" ? 4 : 2);
      } else if (
        esc === "\r" ||
        esc === "\n" ||
        esc === "\u2028" ||
        esc === "\u2029"
      ) {
        i += esc === "\r" && text[i + 1] === "\n" ? 2 : 1;
      } else if (esc === "0") {
        i++;
        if (digit.test(text[i])) fail();
        result += "\0";
      } else if (digit.test(esc)) fail();
      else {
        i++;
        result += specials[esc] ?? esc;
      }
      start = i;
    }
    fail();
  }
  function key() {
    if (text[i] === "'" || text[i] === '"') return string();
    let name = "";
    for (;;) {
      const part = name ? rest : id;
      part.lastIndex = i;
      if (part.test(text)) {
        name += text.slice(i, part.lastIndex);
        i = part.lastIndex;
      }
      if (text[i] !== "\\") break;
      i++;
      if (text[i] !== "u") fail();
      i++;
      const escaped = escapedCode(4);
      const check = name ? rest : id;
      check.lastIndex = 0;
      if (!check.test(escaped)) fail();
      name += escaped;
    }
    if (!name) fail();
    return name;
  }
  function readField() {
    const name = key();
    skip();
    if (text[i] !== ":") fail();
    i++;
    return name;
  }
  function word(literal, value) {
    for (const ch of literal) {
      if (text[i] !== ch) fail();
      i++;
    }
    return value;
  }
  function atom() {
    const first = text[i];
    if (first === '"' || first === "'") return string();
    if (first === "t") return word("true", true);
    if (first === "f") return word("false", false);
    if (first === "n") return word("null", null);
    const begin = i;
    if (first === "+" || first === "-") i++;
    const sign = first === "-" ? -1 : 1;
    if (text[i] === "I") return word("Infinity", sign * Infinity);
    if (text[i] === "N") return word("NaN", NaN);
    if (text[i] === "0" && (text[i + 1] === "x" || text[i + 1] === "X")) {
      i += 2;
      const start = i;
      while (i < text.length && hex.test(text[i])) i++;
      if (i === start) fail();
      return sign * parseInt(text.slice(start, i), 16);
    }
    if (text[i] === ".") {
      i++;
      if (!digit.test(text[i])) fail();
      while (digit.test(text[i])) i++;
    } else {
      if (!digit.test(text[i])) fail();
      if (text[i] === "0") i++;
      else while (digit.test(text[i])) i++;
      if (text[i] === ".") {
        i++;
        while (digit.test(text[i])) i++;
      }
    }
    if (text[i] === "e" || text[i] === "E") {
      i++;
      if (text[i] === "+" || text[i] === "-") i++;
      if (!digit.test(text[i])) fail();
      while (digit.test(text[i])) i++;
    }
    return Number(text.slice(begin, i));
  }
  // A parent receives its child only after the closing delimiter.
  const parents = [];
  let value;
  for (;;) {
    skip();
    if (text[i] === "{" || text[i] === "[") {
      const array = text[i++] === "[";
      const frame = {
        value: array ? [] : {},
        end: array ? "]" : "}",
        key: null,
      };
      skip();
      if (text[i] === frame.end) {
        i++;
        value = frame.value;
      } else {
        parents.push(frame);
        if (!array) frame.key = readField();
        continue;
      }
    } else value = atom();
    for (;;) {
      skip();
      if (!parents.length) {
        if (i !== text.length) fail();
        return value;
      }
      const current = parents[parents.length - 1];
      if (current.key === null) current.value.push(value);
      else if (current.key === "__proto__")
        field(current.value, current.key, value);
      else current.value[current.key] = value;
      if (text[i] !== current.end) {
        if (text[i] !== ",") fail();
        i++;
        skip();
        if (text[i] !== current.end) {
          if (current.key !== null) current.key = readField();
          break;
        }
      }
      i++;
      value = parents.pop().value;
    }
  }
}

function revive(root, fn) {
  const holder = { "": root };
  const todo = [{ parent: holder, key: "" }];
  while (todo.length) {
    const job = todo.pop(),
      { parent, key } = job;
    const value = job.done ? job.value : parent[key];
    if (!job.done && value !== null && typeof value === "object") {
      const keys = Object.keys(value);
      todo.push({ parent, key, value, done: true });
      for (let i = keys.length - 1; i >= 0; i--)
        todo.push({ parent: value, key: keys[i] });
    } else {
      const next = fn.call(parent, key, value);
      if (next === undefined) delete parent[key];
      else field(parent, key, next);
    }
  }
  return holder[""];
}

function parse(input, reviver) {
  const text = String(input);
  let result;
  if (/^\s*(?:\{\s*"|\[)/.test(text) && !/['/]|,\s*[}\]]/.test(text)) {
    try {
      result = JSON.parse(text);
    } catch {
      /* Extended numbers, keys or diagnostics. */
    }
  }
  if (result === undefined) result = decode(text);
  return typeof reviver === "function" ? revive(result, reviver) : result;
}
exports.parse = parse;
