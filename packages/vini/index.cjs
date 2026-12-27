"use strict";

const dictionary = () => Object.create(null);
function quoted(value) {
  const first = value[0];
  return (
    value.length > 1 &&
    (first === '"' || first === "'") &&
    first === value.at(-1)
  );
}

function unsafe(raw) {
  const value = String(raw ?? "").trim();
  if (quoted(value)) {
    if (value[0] === "'") return value.slice(1, -1);
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  const special = value.search(/[;#\\]/);
  if (special < 0) return value;
  let part = 0,
    result = "";
  for (let i = special; i < value.length; i++) {
    const ch = value[i];
    if (ch === "#" || ch === ";")
      return (result + value.slice(part, i)).trimEnd();
    if (ch === "\\") {
      const next = value[i + 1];
      if (next === "#" || next === ";" || next === "\\") {
        result += value.slice(part, i) + next;
        i++;
        part = i + 1;
      }
    }
  }
  return result + value.slice(part);
}
function safe(value) {
  if (typeof value !== "string") return JSON.stringify(value);
  // A doubled slash would decode as one. A slash just before a comment
  // marker would consume its escape. Quoting makes both cases reversible.
  if (
    value.startsWith("[") ||
    quoted(value) ||
    value.trim() !== value ||
    /[\r\n=]|\\[\\;#]/.test(value)
  )
    return JSON.stringify(value);
  return value.replace(/[;#]/g, "\\$&");
}
function section(root, name) {
  let level = root;
  // Dots only indicate nesting in a header. Device keys such as
  // hw.lcd.width must stay literal strings.
  for (const part of name.split(/(?<!\\)\./)) {
    const key = part.replaceAll("\\.", ".");
    if (key === "__proto__") return null;
    if (!Object.hasOwn(level, key)) level[key] = dictionary();
    const next = level[key];
    if (!next || typeof next !== "object" || Array.isArray(next)) return null;
    level = next;
  }
  return level;
}
function decode(source, options = {}) {
  if (typeof source !== "string") throw new TypeError("INI input must be text");
  const root = dictionary();
  const brackets = options.bracketedArray !== false;
  let target = root;
  for (const row of source.split(/\r\n?|\n/)) {
    const line = row.trim();
    if (!line || line[0] === ";" || line[0] === "#") continue;
    if (line[0] === "[" && line.endsWith("]")) {
      target = section(root, unsafe(line.slice(1, -1)));
      continue;
    }
    if (!target) continue;
    const eq = line.indexOf("=");
    let key = unsafe(eq < 0 ? line : line.slice(0, eq));
    const list = brackets && key.length > 2 && key.endsWith("[]");
    if (list) key = key.slice(0, -2);
    if (!key || key === "__proto__") continue;
    let value = eq < 0 ? true : unsafe(line.slice(eq + 1));
    if (value === "true") value = true;
    else if (value === "false") value = false;
    else if (value === "null") value = null;
    const prev = target[key];
    if (Array.isArray(prev)) prev.push(value);
    else if (list || (!brackets && prev !== undefined))
      target[key] = prev === undefined ? [value] : [prev, value];
    else target[key] = value;
  }
  return root;
}

function encode(input, options = {}) {
  if (typeof options === "string") options = { section: options };
  const newline =
    (options.platform ?? process.platform) === "win32" ? "\r\n" : "\n";
  const separator = options.align || options.whitespace ? " = " : "=";
  const blocks = [],
    active = new Set();
  const stack = [{ name: options.section ?? "", data: input }];
  while (stack.length) {
    const { name, data, leave } = stack.pop();
    if (leave) {
      active.delete(data);
      continue;
    }
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new TypeError("Expected an INI settings object");
    if (active.has(data)) throw new TypeError("Circular INI section");
    active.add(data);
    stack.push({ data, leave: true });
    const keys = Object.keys(data);
    if (options.sort) keys.sort();
    const rows = [],
      sections = [];
    let width = 0;
    for (const key of keys) {
      if (key === "__proto__") continue;
      const value = data[key];
      const list = Array.isArray(value);
      if (value !== null && typeof value === "object" && !list) {
        const escaped = key.replaceAll(".", "\\.");
        sections.push({
          data: value,
          name: name ? name + "." + escaped : escaped,
        });
        continue;
      }
      const label =
        safe(key) + (list && options.bracketedArray !== false ? "[]" : "");
      if (options.align) width = Math.max(width, label.length);
      if (list) {
        for (const item of value) rows.push([label, item]);
      } else rows.push([label, value]);
    }
    if (rows.length) {
      let block = name
        ? "[" + safe(name) + "]" + newline + (options.newline ? newline : "")
        : "";
      for (const [label, value] of rows)
        block += label.padEnd(width) + separator + safe(value) + newline;
      blocks.push(block);
    }
    for (let i = sections.length - 1; i >= 0; i--) stack.push(sections[i]);
  }
  return blocks.join(newline);
}
module.exports = {
  decode,
  parse: decode,
  encode,
  stringify: encode,
  safe,
  unsafe,
};
