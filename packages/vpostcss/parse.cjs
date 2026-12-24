"use strict";
const {
  Input,
  Root,
  Rule,
  AtRule,
  Declaration,
  Comment,
} = require("./tree.cjs");
const whitespace = (c) =>
  c === " " || c === "\n" || c === "\t" || c === "\r" || c === "\f";

// Keep block boundaries separate from the component values inside a statement.
// A value may contain a full data URL, a selector list, strings, or another
// block (the token stream of a custom property).
function parse(source, opts = {}) {
  if (typeof source !== "string" && !Buffer.isBuffer(source))
    throw TypeError("Expected CSS text");
  const input = new Input(String(source), opts),
    s = input.css;
  const root = new Root({
    source: { input, start: input.position(0), end: input.position(s.length) },
  });
  let owner = root,
    i = 0,
    depth = 0;
  function closeComment(start) {
    const end = s.indexOf("*/", start + 2);
    if (end < 0) throw input.error("Unclosed comment", start);
    return end + 2;
  }
  function add(node, start, end, before, closed) {
    node.raws.before = before;
    node.parent = owner;
    node.source = { input, start: input.position(start) };
    if (end != null)
      node.source.end = { ...input.position(end - 1), offset: end };
    owner.nodes.push(node);
    if (node.type !== "comment") owner.raws.semicolon = closed;
  }
  function atRule(start, end) {
    const m = /^@([^\s;{}(]+)/.exec(s.slice(start, end));
    if (!m) throw input.error("At-rule without name", start);
    const tail = s.slice(start + m[0].length, end),
      body = tail.trim();
    const left = body ? tail.length - tail.trimStart().length : 0;
    return new AtRule({
      name: m[1],
      params: body,
      raws: {
        afterName: tail.slice(0, left),
        between: tail.slice(left + body.length),
      },
    });
  }
  function declaration(start, end, colon, custom, comments) {
    const prop = s
      .slice(start, colon)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .trimEnd();
    if (!prop || /\s/.test(prop))
      throw input.error(
        "Unknown word " + s.slice(start, end).split(/\s/)[0],
        start,
      );
    let valueStart = colon + 1;
    while (valueStart < end) {
      if (whitespace(s[valueStart])) valueStart++;
      else if (s.startsWith("/*", valueStart))
        valueStart = closeComment(valueStart);
      else break;
    }
    if (valueStart === end) valueStart = colon + 1;
    const raws = { between: s.slice(start + prop.length, valueStart) };
    const node = new Declaration({ prop, raws });
    let raw = s.slice(valueStart, end);
    const imp = /!\s*important\s*$/i.exec(raw);
    if (imp) {
      node.important = true;
      let cut = imp.index;
      while (cut > 0 && whitespace(raw[cut - 1])) cut--;
      if (raw.slice(cut) !== " !important") raws.important = raw.slice(cut);
      raw = raw.slice(0, cut);
    }
    const value = custom ? raw : raw.trimEnd();
    node.value = value;
    if (comments.length) {
      let last = valueStart;
      let result = "";
      for (const [a, b] of comments) {
        if (a < last || b > valueStart + value.length) continue;
        if (
          b < valueStart + value.length &&
          !whitespace(s[a - 1]) &&
          !whitespace(s[b])
        )
          continue;
        result += s.slice(last, a);
        last = b;
      }
      node.value = result + value.slice(last - valueStart);
    }
    if (node.value !== raw) raws.value = { value: node.value, raw };
    return node;
  }
  while (true) {
    const gap = i;
    while (i < s.length && (whitespace(s[i]) || s[i] === ";")) i++;
    const before = s.slice(gap, i),
      start = i;
    if (i === s.length) {
      if (owner !== root)
        throw input.error("Unclosed block", owner.source.start);
      root.raws.after = before;
      return root;
    }
    if (s[i] === "}") {
      if (owner === root) throw input.error("Unexpected }", i);
      owner.raws.after = before;
      owner.source.end = { ...input.position(i), offset: i + 1 };
      owner = owner.parent;
      depth--;
      i++;
      continue;
    }
    if (s.startsWith("/*", i)) {
      i = closeComment(i);
      const content = s.slice(start + 2, i - 2),
        text = content.trim();
      const left = content.length - content.trimStart().length;
      add(
        new Comment({
          text,
          raws: {
            left: content.slice(0, left),
            right: content.slice(left + text.length),
          },
        }),
        start,
        i,
        before,
        false,
      );
      continue;
    }
    const at = s[i] === "@",
      custom = s.startsWith("--", i),
      groups = [],
      comments = [];
    let colon = -1,
      extraColon = -1;
    for (; i < s.length; i++) {
      const ch = s[i];
      if (ch === "\\") {
        if (i + 1 < s.length) i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const pos = i;
        for (i++; i < s.length && s[i] !== ch; i++) if (s[i] === "\\") i++;
        if (i >= s.length) throw input.error("Unclosed string", pos);
        continue;
      }
      if (ch === "/" && s[i + 1] === "*") {
        const end = closeComment(i);
        comments.push([i, end]);
        i = end - 1;
        continue;
      }
      if (
        ch === "(" ||
        ch === "[" ||
        (ch === "{" && (groups.length || (custom && colon >= 0)))
      ) {
        groups.push(i);
        continue;
      }
      if (groups.length) {
        if (ch === ")" || ch === "]" || ch === "}") {
          const open = s[groups.at(-1)];
          if (
            (ch === ")" && open === "(") ||
            (ch === "]" && open === "[") ||
            (ch === "}" && open === "{")
          )
            groups.pop();
        }
        continue;
      }
      if (ch === ":") {
        if (colon < 0) colon = i;
        else extraColon = i;
      }
      if (ch === ";" || ch === "{" || ch === "}") break;
    }
    if (groups.length) throw input.error("Unclosed bracket", groups[0]);
    if (s[i] === "{") {
      if (++depth > 512) throw input.error("Too many nested rules", start);
      const selector = s.slice(start, i).trimEnd();
      const block = at
        ? atRule(start, i)
        : new Rule({
            selector,
            raws: { between: s.slice(start + selector.length, i) },
          });
      block.nodes = [];
      add(block, start, null, before, false);
      owner = block;
      i++;
      continue;
    }
    const semi = s[i] === ";";
    if (!semi && !custom) while (i > start && whitespace(s[i - 1])) i--;
    if (!at && colon < 0)
      throw input.error(
        "Unknown word " + s.slice(start, i).split(/\s/)[0],
        start,
      );
    if (!at && !custom && extraColon !== -1) {
      let p = extraColon;
      while (p > colon + 1 && !whitespace(s[p - 1])) p--;
      while (p > colon + 1 && whitespace(s[p - 1])) p--;
      throw input.error("Missed semicolon", p);
    }
    const node = at
      ? atRule(start, i)
      : declaration(start, i, colon, custom, comments);
    if (semi) i++;
    add(node, start, i, before, semi);
  }
}
module.exports = parse;
