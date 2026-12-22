"use strict";
// Token source coordinates are inclusive indices in the unmodified UTF-16 string.
// Only the values in field 4 undergo CSS input preprocessing and unescaping.
const punctuation = new Map(),
  mirrors = new Map();
const TokenType = { Comment: "comment" };
for (const name of "AtKeyword BadString BadURL CDC CDO Colon Comma Delim Dimension EOF Function Hash Ident Number Percentage Semicolon String URL Whitespace UnicodeRange".split(
  " ",
)) {
  const wire = ["EOF", "CDC", "CDO"].includes(name)
    ? name
    : name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  TokenType[name] = wire + "-token";
}
for (const [label, a, b] of [
  ["Paren", "(", ")"],
  ["Square", "[", "]"],
  ["Curly", "{", "}"],
]) {
  const left = (TokenType["Open" + label] = a + "-token"),
    right = (TokenType["Close" + label] = b + "-token");
  punctuation.set(a, left).set(b, right);
  mirrors.set(left, right).set(right, left);
}
punctuation
  .set(":", TokenType.Colon)
  .set(",", TokenType.Comma)
  .set(";", TokenType.Semicolon);
const byCode = Array(128).fill(null);
for (const [ch, kind] of punctuation) byCode[ch.charCodeAt(0)] = kind;
const HashType = { ID: "id", Unrestricted: "unrestricted" },
  NumberType = { Number: "number", Integer: "integer" };
const ParseErrorMessage = {
  UnexpectedEOFInComment: "Unexpected EOF while consuming a comment.",
  UnexpectedEOFInEscapedCodePoint:
    "Unexpected EOF while consuming an escaped code point.",
  UnexpectedEOFInString: "Unexpected EOF while consuming a string token.",
  UnexpectedEOFInURL: "Unexpected EOF while consuming a url token.",
  UnexpectedCharacterInURL: "Unexpected character while consuming a url token.",
  UnexpectedNewLineInString:
    "Unexpected newline while consuming a string token.",
  InvalidEscapeSequenceInURL:
    "Invalid escape sequence while consuming a url token.",
  InvalidEscapeSequenceAfterBackslash: 'Invalid escape sequence after "\\"',
};
class ParseError extends Error {
  constructor(message, sourceStart, sourceEnd, parserState) {
    super(message);
    this.name = "ParseError";
    Object.assign(this, { sourceStart, sourceEnd, parserState });
  }
}
class ParseErrorWithToken extends ParseError {
  constructor(message, sourceStart, sourceEnd, parserState, token) {
    super(message, sourceStart, sourceEnd, parserState);
    this.token = token;
  }
}
const digit = (c) => c >= 48 && c <= 57;
const first = (c) =>
  c === 95 ||
  (c >= 65 && c <= 90) ||
  (c >= 97 && c <= 122) ||
  c >= 128 ||
  c === 0;
const line = (c) => c === 10 || c === 12 || c === 13;
const white = (c) => line(c) || c === 9 || c === 32;
const hex = (c) => digit(c) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
function escapeAt(s, i) {
  return s.charCodeAt(i) === 92 && !line(s.charCodeAt(i + 1));
}
function identAt(s, i) {
  const c = s.charCodeAt(i);
  if (c !== 45) return first(c) || escapeAt(s, i);
  const next = s.charCodeAt(i + 1);
  return first(next) || next === 45 || escapeAt(s, i + 1);
}
const replacement = "\uFFFD";
const clean = (s) => s.replaceAll("\0", replacement).toWellFormed();
function skipLine(s, i) {
  return i + (s[i] === "\r" && s[i + 1] === "\n" ? 2 : 1);
}
function endToken() {
  return [TokenType.EOF, "", -1, -1, undefined];
}
class Reader {
  constructor({ css, unicodeRangesAllowed }, options) {
    this.text = css.valueOf();
    this.report = options?.onParseError;
    this.ranges = unicodeRangesAllowed;
    this.i = 0;
    this.begin = 0;
  }
  finish(type, data) {
    return [
      type,
      this.text.slice(this.begin, this.i),
      this.begin,
      this.i - 1,
      data,
    ];
  }
  error(key, step, end = this.i - 1) {
    if (this.report)
      this.report(
        new ParseError(ParseErrorMessage[key], this.begin, end, [step, key]),
      );
  }
  // Read the code point following a backslash. A hex escape can end in
  // a single CSS space, including a CRLF pair.
  escape() {
    const s = this.text,
      start = ++this.i;
    if (start >= s.length) {
      this.error("UnexpectedEOFInEscapedCodePoint", "escape");
      return replacement;
    }
    if (!hex(s.charCodeAt(start))) return s[this.i++];
    do this.i++;
    while (this.i - start < 6 && hex(s.charCodeAt(this.i)));
    const code = parseInt(s.slice(start, this.i), 16);
    if (white(s.charCodeAt(this.i))) this.i = skipLine(s, this.i);
    return code === 0 || (code >= 0xd800 && code <= 0xdfff) || code > 0x10ffff
      ? replacement
      : String.fromCodePoint(code);
  }
  name() {
    const s = this.text;
    let part = this.i,
      out = "",
      needsCleaning = false;
    while (this.i < s.length) {
      const c = s.charCodeAt(this.i);
      if (first(c) || digit(c) || c === 45) {
        if (c === 0 || (c >= 0xd800 && c <= 0xdfff)) needsCleaning = true;
        this.i++;
      } else if (escapeAt(s, this.i)) {
        out += s.slice(part, this.i) + this.escape();
        part = this.i;
        needsCleaning = true;
      } else break;
    }
    const result = out + s.slice(part, this.i);
    return needsCleaning ? clean(result) : result;
  }
  numeric() {
    const s = this.text;
    // CSS exponent signs are legal only when followed by digits. Leave
    // an unpaired E in the input so the unit scanner can consume it.
    const begin = this.i,
      signCharacter =
        s[begin] === "+" || s[begin] === "-" ? s[begin] : undefined;
    let cursor = begin + (signCharacter ? 1 : 0),
      type = NumberType.Integer;
    while (digit(s.charCodeAt(cursor))) cursor++;
    if (s[cursor] === "." && digit(s.charCodeAt(cursor + 1))) {
      type = NumberType.Number;
      cursor += 2;
      while (digit(s.charCodeAt(cursor))) cursor++;
    }
    if (s[cursor] === "e" || s[cursor] === "E") {
      let exponent = cursor + 1;
      if (s[exponent] === "+" || s[exponent] === "-") exponent++;
      if (digit(s.charCodeAt(exponent))) {
        type = NumberType.Number;
        cursor = exponent + 1;
        while (digit(s.charCodeAt(cursor))) cursor++;
      }
    }
    this.i = cursor;
    const value =
      cursor === begin + 1
        ? s.charCodeAt(begin) - 48
        : Number(s.slice(begin, cursor));
    if (s[this.i] === "%") {
      this.i++;
      return this.finish(TokenType.Percentage, { value, signCharacter });
    }
    if (identAt(s, this.i))
      return this.finish(TokenType.Dimension, {
        value,
        signCharacter,
        type,
        unit: this.name(),
      });
    return this.finish(TokenType.Number, { value, signCharacter, type });
  }
  quoted(quote) {
    const s = this.text;
    let part = ++this.i,
      value = "";
    while (this.i < s.length) {
      const ch = s[this.i];
      if (ch === quote) {
        value += s.slice(part, this.i++);
        return this.finish(TokenType.String, { value: clean(value) });
      }
      if (line(s.charCodeAt(this.i))) {
        this.error("UnexpectedNewLineInString", "string", this.i);
        return this.finish(TokenType.BadString);
      }
      if (ch !== "\\") {
        this.i++;
        continue;
      }
      value += s.slice(part, this.i);
      if (line(s.charCodeAt(this.i + 1))) this.i = skipLine(s, this.i + 1);
      else if (this.i + 1 === s.length) this.i++;
      else value += this.escape();
      part = this.i;
    }
    this.error("UnexpectedEOFInString", "string");
    return this.finish(TokenType.String, {
      value: clean(value + s.slice(part)),
    });
  }
  badURL(key) {
    const s = this.text;
    while (this.i < s.length) {
      if (escapeAt(s, this.i)) this.escape();
      else if (s[this.i++] === ")") break;
    }
    if (key) this.error(key, "url");
    return this.finish(TokenType.BadURL);
  }
  url() {
    const s = this.text;
    let part = this.i,
      value = "";
    while (white(s.charCodeAt(part))) part++;
    if (s[part] === '"' || s[part] === "'") return null;
    this.i = part;
    while (this.i < s.length) {
      const c = s.charCodeAt(this.i);
      if (c === 41 || white(c)) break;
      if (c === 92) {
        if (!escapeAt(s, this.i))
          return this.badURL("InvalidEscapeSequenceInURL");
        value += s.slice(part, this.i) + this.escape();
        part = this.i;
      } else if (c === 34 || c === 39 || c === 40 || c === 127 || c < 32)
        return this.badURL("UnexpectedCharacterInURL");
      else this.i++;
    }
    value += s.slice(part, this.i);
    while (white(s.charCodeAt(this.i))) this.i++;
    if (this.i === s.length) this.error("UnexpectedEOFInURL", "url");
    else if (s[this.i] !== ")") return this.badURL();
    else this.i++;
    return this.finish(TokenType.URL, { value: clean(value) });
  }
  range() {
    const s = this.text,
      start = this.i + 2;
    let end = start;
    while (end < start + 6 && hex(s.charCodeAt(end))) end++;
    let last = end;
    while (last < start + 6 && s[last] === "?") last++;
    if (last === start) return null;
    this.i = last;
    const base = s.slice(start, end),
      wild = last - end;
    const startOfRange = parseInt(base + "0".repeat(wild), 16);
    let endOfRange = wild
      ? parseInt(base + "f".repeat(wild), 16)
      : startOfRange;
    if (!wild && s[last] === "-" && hex(s.charCodeAt(last + 1))) {
      this.i++;
      while (this.i < last + 7 && hex(s.charCodeAt(this.i))) this.i++;
      endOfRange = parseInt(s.slice(last + 1, this.i), 16);
    }
    return this.finish(TokenType.UnicodeRange, { startOfRange, endOfRange });
  }
  next() {
    const s = this.text,
      i = (this.begin = this.i);
    if (i >= s.length) return endToken();
    const c = s.charCodeAt(i),
      ch = s[i],
      next = s.charCodeAt(i + 1);
    if (white(c)) {
      do this.i++;
      while (white(s.charCodeAt(this.i)));
      return this.finish(TokenType.Whitespace);
    }
    const fixed = c < 128 && byCode[c];
    if (fixed) {
      this.i++;
      return this.finish(fixed);
    }
    if (c === 34 || c === 39) return this.quoted(ch);
    if (c === 47 && next === 42) {
      const end = s.indexOf("*/", i + 2);
      this.i = end < 0 ? s.length : end + 2;
      if (end < 0) this.error("UnexpectedEOFInComment", "comment");
      return this.finish(TokenType.Comment);
    }
    if (
      digit(c) ||
      (c === 46 && digit(next)) ||
      ((c === 43 || c === 45) &&
        (digit(next) || (next === 46 && digit(s.charCodeAt(i + 2)))))
    )
      return this.numeric();
    if (c === 45 && s.startsWith("-->", i)) {
      this.i += 3;
      return this.finish(TokenType.CDC);
    }
    if (c === 60 && s.startsWith("<!--", i)) {
      this.i += 4;
      return this.finish(TokenType.CDO);
    }
    if (
      c === 35 &&
      (first(next) || next === 45 || digit(next) || escapeAt(s, i + 1))
    ) {
      this.i++;
      const type = identAt(s, this.i) ? HashType.ID : HashType.Unrestricted;
      return this.finish(TokenType.Hash, { value: this.name(), type });
    }
    if (c === 64 && identAt(s, i + 1)) {
      this.i++;
      return this.finish(TokenType.AtKeyword, { value: this.name() });
    }
    if (this.ranges && (c === 85 || c === 117) && next === 43) {
      const range = this.range();
      if (range) return range;
    }
    if (identAt(s, i)) {
      const value = this.name();
      if (s[this.i] !== "(") return this.finish(TokenType.Ident, { value });
      this.i++;
      if (value.length === 3 && value.toLowerCase() === "url") {
        const result = this.url();
        if (result) return result;
      }
      return this.finish(TokenType.Function, { value });
    }
    this.i++;
    if (c === 92)
      this.error("InvalidEscapeSequenceAfterBackslash", "delimiter");
    return this.finish(TokenType.Delim, { value: ch });
  }
}
function tokenize(input, options) {
  const r = new Reader(input, options),
    all = [];
  while (r.i < r.text.length) all.push(r.next());
  all.push(endToken());
  return all;
}
function tokenizer(input, options) {
  const r = new Reader(input, options);
  return { nextToken: () => r.next(), endOfFile: () => r.i >= r.text.length };
}

// Serialize the replacement while keeping the token anchored to its old span.
function spelling(name, unit) {
  if (!name) throw new TypeError("CSS identifiers cannot be empty");
  let result = "";
  for (let i = 0; i < name.length; i++) {
    const c = name.charCodeAt(i);
    if (c === 0) result += replacement;
    else if (
      c < 32 ||
      c === 127 ||
      (digit(c) && (i === 0 || (i === 1 && name[0] === "-"))) ||
      (unit && i === 0 && (c === 101 || c === 69))
    )
      result += "\\" + c.toString(16) + " ";
    else if (first(c) || digit(c) || (c === 45 && name.length > 1))
      result += name[i];
    else result += "\\" + name[i];
  }
  return result;
}
function mutateUnit(item, name) {
  const number = item[4].value;
  item[1] =
    (item[4].signCharacter === "+" ? "+" : Object.is(number, -0) ? "-" : "") +
    number +
    spelling(name, true);
  item[4].unit = name;
}
function mutateIdent(item, name) {
  item[1] = spelling(name, false);
  item[4].value = name;
}
function mirrorVariantType(kind) {
  return mirrors.get(kind) ?? null;
}
function mirrorVariant(token) {
  const kind = mirrorVariantType(token[0]);
  return kind ? [kind, kind[0], -1, -1, undefined] : null;
}
function cloneTokens(items) {
  return items.map(([kind, raw, start, end, details]) => [
    kind,
    raw,
    start,
    end,
    details && { ...details },
  ]);
}
function stringify(...args) {
  const items =
    Array.isArray(args[0]?.[0]) || args[0]?.length === 0 ? args.flat() : args;
  let result = "";
  for (const item of items) result += item[1];
  return result;
}
const known = new Set(Object.values(TokenType));
function isToken(x) {
  return (
    Array.isArray(x) &&
    known.has(x[0]) &&
    typeof x[1] === "string" &&
    typeof x[2] === "number" &&
    typeof x[3] === "number"
  );
}
function isTokenNumeric(x) {
  return (
    x?.[0] === TokenType.Number ||
    x?.[0] === TokenType.Dimension ||
    x?.[0] === TokenType.Percentage
  );
}
function isTokenWhiteSpaceOrComment(x) {
  return x?.[0] === TokenType.Comment || x?.[0] === TokenType.Whitespace;
}
module.exports = {
  tokenize,
  tokenizer,
  TokenType,
  NumberType,
  HashType,
  ParseError,
  ParseErrorWithToken,
  ParseErrorMessage,
  mutateIdent,
  mutateUnit,
  mirrorVariant,
  mirrorVariantType,
  cloneTokens,
  stringify,
  isToken,
  isTokenNumeric,
  isTokenWhiteSpaceOrComment,
};
for (const [name, kind] of Object.entries(TokenType))
  module.exports["isToken" + name] = (x) => x?.[0] === kind;
