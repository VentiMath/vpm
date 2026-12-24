"use strict";
const width = require("vstring-width");
const { segments } = require("vstrip-ansi");
const { codes } = require("vansi-styles");
const special = /[^\x20-\x7e]/;
const commands = /[\x1b\x90\x98\x9b\x9d-\x9f]/;
const color = /^(?:\x1b\[|\x9b)([\d:;]*)m$/;
const link = /^(\x1b\]|\x9d)8;[^;]*;([\s\S]*?)(\x07|\x1b\\|\x9c)$/;
let graphemes;

// Positions here are offsets into the command-free text. The first and
// last selected glyphs must both fit entirely inside the column window.
function range(text, start, end) {
  if (!special.test(text)) return [start, Math.min(text.length, end)];
  graphemes ??= new Intl.Segmenter("en", { granularity: "grapheme" });
  let left = -1,
    right = -1,
    column = 0;
  for (const { segment, index } of graphemes.segment(text)) {
    if (column >= end) break;
    const next = column + width(segment);
    if (next > end) break;
    if (column >= start) {
      if (left < 0) left = index;
      right = index + segment.length;
    }
    column = next;
  }
  return [left, right];
}

// Index styles by the property they replace. Bold and dim coexist even
// though SGR 22 ends both. RGB operands including zero are data, not resets.
function update(active, raw) {
  const url = link.exec(raw);
  if (url) {
    if (url[2]) active.set("url", [raw, url[1] + "8;;" + url[3]]);
    else active.delete("url");
    return;
  }
  const m = color.exec(raw);
  if (!m) return;
  const params = m[1].split(";");
  for (let i = 0; i < params.length; i++) {
    const first = i,
      token = params[i],
      n = parseInt(token || "0", 10);
    if (n === 0) {
      // SGR reset leaves OSC 8 hyperlinks intact.
      for (const key of active.keys()) if (key !== "url") active.delete(key);
      continue;
    }
    if (n === 22) {
      active.delete(1);
      active.delete(2);
      continue;
    }
    const extended = n === 38 || n === 48 || n === 58;
    const off = extended
      ? n + 1
      : n === 5 || n === 6
        ? 25
        : n === 21
          ? 24
          : codes.get(n);
    if (!off) {
      active.delete(n);
      continue;
    }
    if (extended && !token.includes(":")) {
      const count = params[i + 1] === "2" ? 4 : params[i + 1] === "5" ? 2 : 0;
      if (!count || i + count >= params.length) break;
      i += count;
    }
    active.set(n === 1 || n === 2 ? n : off, [
      "\x1b[" + params.slice(first, i + 1).join(";") + "m",
      "\x1b[" + off + "m",
    ]);
  }
}
function closing(raw) {
  const match = color.exec(raw);
  if (match)
    return match[1]
      .split(";")
      .every((p) => /^(?:0?|2[2-59]|27|28|39|49|55|59)$/.test(p));
  const url = link.exec(raw);
  return url && !url[2];
}
function sliceAnsi(input, start, end = Infinity) {
  if (typeof input !== "string") throw new TypeError("Expected a string");
  start = Math.max(0, Math.ceil(start));
  end = Number.isNaN(end) ? Infinity : Math.floor(end);
  if (!(end > start)) return "";
  if (!special.test(input)) return input.slice(start, end);
  if (!commands.test(input)) {
    const [left, right] = range(input, start, end);
    return input.slice(left, right);
  }
  let text = "";
  const marks = [];
  for (const [part, control] of segments(input)) {
    if (control) marks.push([text.length, part]);
    else text += part;
  }
  const [left, right] = range(text, start, end);
  if (left >= right) return "";
  const active = new Map();
  let i = 0;
  // Replay only state which still affects the first selected glyph.
  while (i < marks.length && marks[i][0] <= left) update(active, marks[i++][1]);
  let result = "",
    cursor = left;
  for (const [open] of active.values()) result += open;
  for (; i < marks.length; i++) {
    const [at, raw] = marks[i];
    if (at > right || (at === right && !closing(raw))) break;
    result += text.slice(cursor, at) + raw;
    cursor = at;
    update(active, raw);
  }
  result += text.slice(cursor, right);
  let suffix = "";
  for (const [, close] of active.values())
    if (!suffix.startsWith(close)) suffix = close + suffix;
  return result + suffix;
}
module.exports = sliceAnsi;
