"use strict";
const types = require("vast-types");
const { generate } = require("./generate.cjs");

// Keep edit history off the AST. A moved node retains its source, even when
// it is inserted into a different tree or printed on its own.
const records = new WeakMap();
const metadata = new Set([
  "loc",
  "range",
  "start",
  "end",
  "extra",
  "tokens",
  "errors",
  "raw",
  "comments",
  "leadingComments",
  "trailingComments",
  "innerComments",
  "original",
  "parent",
]);
function isNode(x) {
  return typeof x?.type === "string";
}
function remember(tree, source) {
  function save(n) {
    if (!isNode(n) || records.has(n)) return;
    const { start, end } = n;
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      end < start ||
      end > source.length
    )
      throw new TypeError("Expected parser offsets for " + n.type);
    const old = Object.create(null);
    records.set(n, { source, start, end, old });
    for (const k of Object.keys(n)) {
      if (metadata.has(k)) continue;
      const x = n[k];
      if (Array.isArray(x)) {
        old[k] = x.slice();
        for (const item of x) save(item);
      } else {
        old[k] = k === "value" && n.type === "TemplateElement" ? { ...x } : x;
        save(x);
      }
    }
  }
  save(tree);
}
function parse(source, options = {}) {
  if (typeof source !== "string")
    throw new TypeError("Expected JavaScript source text");
  const parser = options.parser;
  if (typeof parser?.parse !== "function")
    throw new TypeError(
      "Supply a parser with a parse method and source offsets",
    );
  let tree = parser.parse(source, {
    sourceType: options.sourceType ?? "module",
    tokens: options.tokens !== false,
    loc: true,
    range: true,
  });
  if (tree?.type === "Program")
    tree = {
      type: "File",
      program: tree,
      start: 0,
      end: source.length,
      tokens: tree.tokens,
    };
  if (tree?.type !== "File" || tree.program?.type !== "Program")
    throw new TypeError("Expected a File or Program");
  remember(tree, source);
  return tree;
}

function print(tree, options = {}) {
  const active = new Set();
  function text(n, parent, key) {
    if (!n) throw TypeError("Missing syntax node");
    const rec = records.get(n);
    const out = edit(n, parent, key);
    return out ?? rec.source.slice(rec.start, rec.end);
  }
  function edit(n, parent, key) {
    if (active.has(n)) throw TypeError("Circular syntax tree");
    active.add(n);
    try {
      const rec = records.get(n);
      if (!rec) return generate(n, text, options, parent, key);
      const { source, start, end, old } = rec;
      const patches = [];
      const fresh = () => generate(n, text, options, parent, key);
      if (n.type !== old.type || (n.type !== "File" && n.comments?.length))
        return fresh();
      for (const k in old) {
        const a = old[k],
          b = n[k];
        if (Array.isArray(a)) {
          if (!Array.isArray(b)) return fresh();
          if (a.length !== b.length || a.some((v, i) => v !== b[i])) {
            if (!list(k, a, b, n, rec, patches)) return fresh();
          } else
            for (const item of a)
              if (isNode(item)) child(item, item, n, k, patches);
        } else if (isNode(a)) {
          if (!isNode(b)) return fresh();
          child(a, b, n, k, patches);
        } else if (k === "value" && n.type === "TemplateElement") {
          if (a.raw !== b.raw || a.cooked !== b.cooked) return fresh();
        } else if (a !== b) {
          if (
            k === "name" &&
            n.type === "Identifier" &&
            source.startsWith(a, start)
          ) {
            patches.push([start, start + a.length, b]);
            continue;
          }
          return fresh();
        }
      }
      if (!patches.length) return null;
      // A shorthand token can stand for two distinct bindings. Editing
      // only one must expand the shorthand rather than rename the other.
      if (
        n.type === "ImportSpecifier" &&
        old.local &&
        old.local.start === old.imported.start &&
        n.local.name !== n.imported.name
      )
        return fresh();
      if (
        n.type === "ExportSpecifier" &&
        old.local.start === old.exported.start &&
        n.local.name !== n.exported.name
      )
        return fresh();
      if (
        (n.type === "ObjectProperty" || n.type === "Property") &&
        n.shorthand &&
        n.value.name !== n.key.name
      )
        return fresh();
      patches.sort((a, b) => a[0] - b[0]);
      let at = start,
        out = "";
      for (const [lo, hi, str] of patches) {
        if (lo < at || hi > end) return fresh();
        out += source.slice(at, lo) + str;
        at = hi;
      }
      return out + source.slice(at, end);
    } finally {
      active.delete(n);
    }
  }
  function child(a, b, parent, key, patches) {
    const str = a === b ? edit(b, parent, key) : text(b, parent, key);
    if (str !== null) {
      const { start, end } = records.get(a);
      patches.push([start, end, str]);
    }
  }
  // Anchor a changed list to the parser's original boundaries. Preserve
  // untouched separators and comments between surviving neighbours.
  function list(key, before, after, parent, record, patches) {
    const { source } = record;
    const line = source.includes("\r\n") ? "\r\n" : "\n";
    const statements = key === "body" && parent.type === "Program";
    const attrs = key === "attributes" && parent.type === "JSXOpeningElement";
    const children = key === "children" && parent.type.startsWith("JSX");
    const comma = [
      "properties",
      "specifiers",
      "arguments",
      "params",
      "elements",
      "declarations",
    ].includes(key);
    if (!statements && !attrs && !children && !comma) return false;
    if (
      key === "specifiers" &&
      parent.type === "ImportDeclaration" &&
      (before.some((x) => x.type !== "ImportSpecifier") ||
        after.some((x) => x.type !== "ImportSpecifier") ||
        !after.length)
    )
      return false;
    if (statements && !before.length) {
      const at = record.end;
      const gap = at && source[at - 1] !== "\n" ? line : "";
      patches.push([
        at,
        at,
        gap + after.map((x) => text(x, parent, key)).join(line),
      ]);
      return true;
    }
    if (
      !before.length ||
      before.some((x) => !isNode(x)) ||
      after.some((x) => !isNode(x))
    )
      return false;
    if (statements && after.length > before.length) {
      // Imports inserted after a line-end comment belong on the next line.
      // Do not move comments describing the following statement.
      let pos = 0;
      while (pos < before.length && before[pos] === after[pos]) pos++;
      const added = after.length - before.length;
      if (before.slice(pos).every((v, i) => v === after[pos + added + i])) {
        for (const item of before) child(item, item, parent, key, patches);
        let insert = after
          .slice(pos, pos + added)
          .map((item) => text(item, parent, key))
          .join(line);
        let at = pos
          ? records.get(before[pos - 1]).end
          : records.get(before[0]).start;
        const next =
          pos < before.length ? records.get(before[pos]).start : record.end;
        if (pos) {
          const comment = source
            .slice(at, next)
            .match(/^[ \t]*(?:\/\/[^\r\n]*|\/\*.*?\*\/)/);
          if (comment) at += comment[0].length;
          insert = line + insert;
        } else insert += line;
        patches.push([at, at, insert]);
        return true;
      }
    }
    const indices = new Map(before.map((v, i) => [v, i]));
    const first = records.get(before[0]),
      last = records.get(before.at(-1));
    let start = first.start,
      end = last.end;
    if (attrs && !after.length)
      while (start > record.start && /[ \t]/.test(source[start - 1])) start--;
    const sep = statements ? line : attrs ? " " : comma ? ", " : "";
    let content = "";
    for (let i = 0; i < after.length; i++) {
      const item = after[i];
      if (i) {
        const left = indices.get(after[i - 1]),
          right = indices.get(item);
        content +=
          left !== undefined && right === left + 1
            ? source.slice(
                records.get(before[left]).end,
                records.get(item).start,
              )
            : sep;
      }
      content += text(item, parent, key);
    }
    patches.push([start, end, content]);
    return true;
  }
  const code = text(tree instanceof types.NodePath ? tree.value : tree);
  return {
    code,
    toString() {
      return code;
    },
  };
}
module.exports = { parse, print, types, visit: types.visit };
