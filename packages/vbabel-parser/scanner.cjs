"use strict";
const word = /[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*/uy;
const number =
  /(?:0[xX][a-fA-F0-9_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?)n?/y;
const punctuation =
  />>>=|===|!==|>>>|>>=|<<=|&&=|\|\|=|\?\?=|\*\*=|\.\.\.|=>|\?\.(?!\d)|\+\+|--|&&|\|\||\?\?|\*\*|<<|>>|[+\-*/%<>=!^|&]=|./uy;
const gaps = /\s+/y;
function match(re, source, i) {
  re.lastIndex = i;
  return re.exec(source)?.[0];
}
const simple = {
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
  v: "\v",
  0: "\0",
};
function decode(text) {
  if (!text.includes("\\")) return text;
  return text.replace(
    /\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g,
    (_, code) => {
      if (code.length > 1 && code[0] !== "\r")
        return String.fromCodePoint(
          parseInt(code.slice(code[1] === "{" ? 2 : 1), 16),
        );
      if (code === "u" || code === "x")
        throw new SyntaxError("Incomplete escape");
      return /^[\r\n\u2028\u2029]/.test(code) ? "" : (simple[code] ?? code);
    },
  );
}
class Scanner {
  constructor(source, options = {}) {
    if (typeof source !== "string") throw TypeError("Expected source text");
    this.s = source;
    this.lastArrow = source.lastIndexOf("=>");
    this.options = options;
    const plugins = (options.plugins || []).map((x) =>
      Array.isArray(x) ? x[0] : x,
    );
    this.ts = plugins.includes("typescript");
    this.jsx = plugins.includes("jsx");
    this.lines = [0];
    this.comments = [];
    this.last = 0;
    this.shebang = null;
    for (const m of source.matchAll(/\r\n|[\r\n\u2028\u2029]/g))
      this.lines.push(m.index + m[0].length);
    if (source.startsWith("#!")) {
      this.last = this.lines[1] ?? source.length;
      const value = source.slice(2, this.last).replace(/[\r\n]+$/, "");
      this.shebang = this.node(
        0,
        "InterpreterDirective",
        { value },
        value.length + 2,
      );
    }
    this.read(this.last);
  }
  point(index) {
    let l = 0,
      h = this.lines.length;
    while (l + 1 < h) {
      const k = (l + h) >>> 1;
      if (this.lines[k] <= index) l = k;
      else h = k;
    }
    return { line: l + 1, column: index - this.lines[l], index };
  }
  node(start, type, fields, end = this.last) {
    const loc = { start: this.point(start), end: this.point(end) };
    if (this.options.sourceFilename) loc.filename = this.options.sourceFilename;
    if (type === "Identifier") loc.identifierName = fields.name;
    const n = { type, start, end, loc, ...fields };
    if (this.options.ranges) n.range = [start, end];
    return n;
  }
  error(message = "Unexpected " + (this.t || "end of input"), at = this.i) {
    const loc = this.point(at);
    throw Object.assign(
      new SyntaxError(message + " (" + loc.line + ":" + loc.column + ")"),
      { pos: at, loc, code: "BABEL_PARSER_SYNTAX_ERROR" },
    );
  }
  read(pos) {
    const s = this.s;
    let i = pos;
    for (;;) {
      while (s[i] === " " || s[i] === "\t") i++;
      const space =
        s.charCodeAt(i) < 33 || s.charCodeAt(i) >= 160
          ? match(gaps, s, i)
          : null;
      if (space) i += space.length;
      if (s[i] !== "/" || (s[i + 1] !== "/" && s[i + 1] !== "*")) break;
      const block = s[i + 1] === "*";
      let end = i + 2;
      if (block) {
        end = s.indexOf("*/", end);
        if (end === -1) this.error("Unterminated comment", i);
      } else while (end < s.length && !/[\r\n\u2028\u2029]/.test(s[end])) end++;
      this.comments.push(
        this.node(
          i,
          block ? "CommentBlock" : "CommentLine",
          { value: s.slice(i + 2, end) },
          end + (block ? 2 : 0),
        ),
      );
      i = end + (block ? 2 : 0);
    }
    this.newline = i > pos && /[\r\n\u2028\u2029]/.test(s.slice(pos, i));
    this.i = i;
    let token, kind;
    if (i === s.length) {
      token = "";
      kind = "end";
    } else if (s[i] === "'" || s[i] === '"') {
      let j = i + 1;
      for (; j < s.length && s[j] !== s[i]; j++) {
        if (s[j] === "\\") {
          j++;
          if (s[j] === "\r" && s[j + 1] === "\n") j++;
        } else if (s[j] === "\r" || s[j] === "\n")
          this.error("Unterminated string", i);
      }
      if (j >= s.length) this.error("Unterminated string", i);
      token = s.slice(i, j + 1);
      kind = "str";
    } else if (
      "()[]{},:;#".includes(s[i]) ||
      (s[i] === "." && s[i + 1] !== "." && !/[0-9]/.test(s[i + 1]))
    ) {
      token = s[i];
      kind = "op";
    } else if ((token = match(word, s, i))) kind = "id";
    else if ((token = match(number, s, i))) kind = "num";
    else {
      token = match(punctuation, s, i);
      kind = "op";
      if (!token) this.error("Unknown character", i);
    }
    this.t = token;
    this.kind = kind;
    this.next = i + token.length;
  }
  advance(end = this.next) {
    const old = this.t;
    this.last = end;
    this.read(end);
    return old;
  }
  eat(t) {
    if (this.t !== t) return false;
    this.advance();
    return true;
  }
  want(t) {
    if (!this.eat(t))
      this.error("Expected " + t + " before " + (this.t || "end of input"));
  }
  save() {
    return [
      this.t,
      this.kind,
      this.i,
      this.next,
      this.last,
      this.newline,
      this.comments.length,
    ];
  }
  restore(mark) {
    [
      this.t,
      this.kind,
      this.i,
      this.next,
      this.last,
      this.newline,
      this.comments.length,
    ] = mark;
  }
  ahead() {
    const mark = this.save();
    this.advance();
    const t = this.t;
    this.restore(mark);
    return t;
  }
  attempt(run) {
    const mark = this.save();
    try {
      return run();
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
      this.restore(mark);
      return null;
    }
  }
  id() {
    const start = this.i;
    if (this.kind !== "id") this.error("Expected an identifier");
    return this.node(start, "Identifier", { name: this.advance() });
  }
  literal() {
    const start = this.i,
      kind = this.kind,
      raw = this.advance();
    let type, value;
    if (kind === "str") {
      type = "StringLiteral";
      value = decode(raw.slice(1, -1));
    } else if (kind === "num") {
      const n = raw.replaceAll("_", "");
      if (n.endsWith("n")) {
        type = "BigIntLiteral";
        value = BigInt(n.slice(0, -1));
      } else {
        type = "NumericLiteral";
        value = Number(n);
      }
    } else if (raw === "null") return this.node(start, "NullLiteral", {});
    else {
      type = "BooleanLiteral";
      value = raw === "true";
    }
    return this.node(start, type, { value, extra: { raw, rawValue: value } });
  }
  regexp() {
    const start = this.i,
      s = this.s;
    let set = false,
      j = start + 1;
    for (; j < s.length; j++) {
      const c = s[j];
      if (c === "\\") j++;
      else if (c === "[") set = true;
      else if (c === "]") set = false;
      else if (c === "/" && !set) break;
      else if (c === "\n" || c === "\r") this.error("Unterminated regexp");
    }
    if (j >= s.length) this.error("Unterminated regexp");
    const pattern = s.slice(start + 1, j),
      flags = match(word, s, j + 1) || "";
    this.advance(j + 1 + flags.length);
    return this.node(start, "RegExpLiteral", { pattern, flags });
  }
  template(mode) {
    const start = this.i,
      s = this.s,
      quasis = [],
      expressions = [];
    let from = start + 1;
    for (;;) {
      let j = from;
      for (; j < s.length; j++) {
        if (s[j] === "\\") j++;
        else if (s[j] === "`" || (s[j] === "$" && s[j + 1] === "{")) break;
      }
      if (j >= s.length) this.error("Unterminated template", from);
      const raw = s.slice(from, j).replace(/\r\n?/g, "\n"),
        tail = s[j] === "`";
      let cooked;
      try {
        cooked = decode(raw);
      } catch (error) {
        if (mode !== "tagged") throw error;
        cooked = null;
      }
      quasis.push(
        this.node(from, "TemplateElement", { value: { raw, cooked }, tail }, j),
      );
      if (tail) {
        this.advance(j + 1);
        break;
      }
      this.advance(j + 2);
      expressions.push(mode === "type" ? this.typeExpr() : this.expression());
      if (this.t !== "}") this.error("Expected end of interpolation");
      from = this.next;
    }
    return this.node(start, "TemplateLiteral", { quasis, expressions });
  }
}
module.exports = Scanner;
