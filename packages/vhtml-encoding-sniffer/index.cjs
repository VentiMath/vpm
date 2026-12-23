"use strict";
const { Buffer } = require("node:buffer");
const {
  getBOMEncoding,
  labelToName,
} = require("vexodus-bytes/encoding-lite.js");
const gap = (c) =>
  c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\f";
const is16 = (name) => name === "UTF-16LE" || name === "UTF-16BE";

// Only consider a quoted XML encoding in the initial declaration, and
// only after a complete HTML prescan did not find a usable meta tag.
function xml(text) {
  if (!text.startsWith("<?xml")) return null;
  const end = text.indexOf(">");
  const keyword = text.indexOf("encoding", 5);
  if (keyword < 0 || end <= keyword) return null;
  const rest = text.slice(keyword + 8, end);
  const pair = /^[\x00- ]*=[\x00- ]*(["'])([^\x00- ]*?)\1/.exec(rest);
  if (!pair) return null;
  const name = labelToName(pair[2]);
  return is16(name) ? "UTF-8" : name;
}

function pragmaValue(content) {
  const prefix = /charset[\t\n\f\r ]*=[\t\n\f\r ]*/i.exec(content);
  if (!prefix) return null;
  const start = prefix.index + prefix[0].length;
  const first = content[start];
  if (first === '"' || first === "'") {
    const close = content.indexOf(first, start + 1);
    return close < 0 ? null : content.slice(start + 1, close);
  }
  let pos = start;
  while (pos < content.length && content[pos] !== ";" && !gap(content[pos]))
    pos++;
  return content.slice(start, pos);
}
function declared(attrs) {
  const label =
    attrs.charset ??
    (attrs["http-equiv"]?.toLowerCase() === "content-type" &&
    attrs.content !== undefined
      ? pragmaValue(attrs.content)
      : null);
  if (!label) return null;
  const name = labelToName(label);
  if (is16(name)) return "UTF-8";
  return name === "x-user-defined" ? "windows-1252" : name;
}
// Visit all attributes so that markup inside a quoted value on a different
// element cannot be mistaken for a real declaration. Each cursor moves only
// forward. Values on ordinary tags are never retained.
function attributes(text, pos, attrs) {
  while (pos < text.length) {
    const c = text[pos];
    if (c === ">") return pos + 1;
    if (gap(c) || c === "/") {
      pos++;
      continue;
    }
    const begin = pos++;
    while (
      pos < text.length &&
      !gap(text[pos]) &&
      text[pos] !== "/" &&
      text[pos] !== ">" &&
      text[pos] !== "="
    )
      pos++;
    const key = attrs ? text.slice(begin, pos).toLowerCase() : null;
    while (gap(text[pos])) pos++;
    let value = "";
    if (text[pos] === "=") {
      pos++;
      while (gap(text[pos])) pos++;
      const quote = text[pos];
      if (quote === "'" || quote === '"') {
        const last = text.indexOf(quote, ++pos);
        if (last < 0) return -1;
        if (attrs) value = text.slice(pos, last);
        pos = last + 1;
      } else {
        const start = pos;
        while (pos < text.length && !gap(text[pos]) && text[pos] !== ">") pos++;
        if (attrs) value = text.slice(start, pos);
      }
    }
    if (attrs && attrs[key] === undefined) attrs[key] = value;
  }
  return -1;
}
function meta(text) {
  let pos = 0;
  while (pos < text.length) {
    const open = text.indexOf("<", pos);
    if (open < 0) break;
    if (text.startsWith("<!--", open)) {
      const end = text.indexOf("-->", open + 2);
      if (end < 0) break;
      pos = end + 3;
      continue;
    }
    pos = open + 1;
    const endTag = text[pos] === "/";
    if (endTag) pos++;
    const ch = text.charCodeAt(pos) | 32;
    if (ch < 97 || ch > 122) {
      if (endTag || text[pos] === "!" || text[pos] === "?") {
        const end = text.indexOf(">", pos);
        if (end < 0) break;
        pos = end + 1;
      }
      continue;
    }
    const start = pos;
    while (
      pos < text.length &&
      !gap(text[pos]) &&
      text[pos] !== ">" &&
      text[pos] !== "/"
    )
      pos++;
    if (text[pos] === ">") {
      pos++;
      continue;
    }
    const attrs =
      !endTag &&
      pos - start === 4 &&
      text.slice(start, pos).toLowerCase() === "meta"
        ? Object.create(null)
        : null;
    pos = attributes(text, pos, attrs);
    if (pos < 0) break;
    if (attrs) {
      const name = declared(attrs);
      if (name) return name;
    }
  }
  return null;
}
function sniffHTMLEncoding(
  bytes,
  { transportLayerEncodingLabel, defaultEncoding = "windows-1252" } = {},
) {
  if (
    !(bytes instanceof Uint8Array) &&
    (!ArrayBuffer.isView(bytes) ||
      Object.prototype.toString.call(bytes) !== "[object Uint8Array]")
  )
    throw new TypeError("Expected HTML bytes");
  const bom = getBOMEncoding(bytes);
  if (bom) return labelToName(bom);
  if (transportLayerEncodingLabel != null) {
    const name = labelToName(transportLayerEncodingLabel);
    if (name) return name;
  }
  // A byte-preserving 1:1 prefix keeps the cutoff independent of UTF-8 length.
  const limit = Math.min(1024, bytes.byteLength);
  const view = Buffer.isBuffer(bytes)
    ? bytes
    : Buffer.from(bytes.buffer, bytes.byteOffset, limit);
  const text = view.toString("latin1", 0, limit);
  if (!text.includes("<")) return defaultEncoding;
  if (text.startsWith("<\0?\0x\0")) return "UTF-16LE";
  if (text.startsWith("\0<\0?\0x")) return "UTF-16BE";
  // Most test documents have no declarations. A negative result can skip
  // tokenization. A positive result still needs a real tag outside comments.
  const html = /<meta/i.test(text) ? meta(text) : null;
  return html ?? xml(text) ?? defaultEncoding;
}
module.exports = sniffHTMLEncoding;
