"use strict";
const { Buffer } = require("node:buffer");
const { TextDecoder } = require("node:util");
const { DOMParser } = require("vxmldom");
const { create, stringWriter } = require("vxmlbuilder");

const xml = new DOMParser({
  normalizeLineEndings: (input) => input.replace(/\r\n?/g, "\n"),
});
const decoder = new TextDecoder("utf-8", { fatal: true });
const min = -(1n << 63n),
  max = (1n << 64n) - 1n;
const integerRange = (n) => {
  if (n < min || n > max) throw new RangeError("Integer outside plist range");
  return n;
};
function integer(text, bigint) {
  if (!/^[+-]?(?:\d+|0[xX][0-9a-fA-F]+)$/.test(text))
    throw new SyntaxError("Invalid plist integer");
  const digits = text.replace(/^[+-]/, "");
  const magnitude = digits.replace(/^0[xX]/, "").replace(/^0+/, "");
  if (magnitude.length > 20)
    throw new RangeError("Integer outside plist range");
  const number = integerRange((text[0] === "-" ? -1n : 1n) * BigInt(digits));
  const rounded = Number(number);
  return bigint && !Number.isSafeInteger(rounded) ? number : rounded;
}
function data(value) {
  const text = value.replace(/[ \t\n\r]/g, "");
  if (
    /[^a-zA-Z0-9+/=]/.test(text) ||
    !/^[^=]*={0,2}$/.test(text) ||
    text.length % 4 === 1 ||
    (text.endsWith("=") && text.length % 4 !== 0)
  )
    throw new SyntaxError("Invalid plist data");
  return Buffer.from(text, "base64");
}
function date(value) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value))
    throw new SyntaxError("Invalid plist date");
  const stamp = new Date(value);
  if (
    !Number.isFinite(stamp.getTime()) ||
    stamp.toISOString().slice(0, 19) !== value.slice(0, 19)
  )
    throw new SyntaxError("Invalid plist date");
  return stamp;
}
function scalar(node, bigint) {
  for (const part of node.childNodes)
    if (part.nodeType === 1)
      throw new SyntaxError("Unexpected nested plist value");
  const name = node.tagName,
    value = node.textContent;
  if (name === "key" || name === "string") return value;
  const text = value.trim();
  switch (name) {
    case "data":
      return data(value);
    case "date":
      return date(text);
    case "integer":
      return integer(text, bigint);
    case "real":
      if (
        !/^[+-]?(?:(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|Infinity|NaN)$/.test(
          text,
        )
      )
        throw new SyntaxError("Invalid plist real");
      return Number(text);
    case "true":
    case "false":
    case "null":
      if (text) throw new SyntaxError("Unexpected plist content");
      return name === "null" ? null : name === "true";
    default:
      throw new SyntaxError("Unknown plist value: " + name);
  }
}
function child(frame) {
  const nodes = frame.node.childNodes;
  while (frame.next < nodes.length) {
    const item = nodes[frame.next++];
    if (item.nodeType === 1) return item;
    if ((item.nodeType === 3 || item.nodeType === 4) && item.nodeValue.trim())
      throw new SyntaxError("Unexpected text in plist container");
  }
  return null;
}
function parse(input, options = {}) {
  if (typeof input !== "string") input = decoder.decode(input);
  const node = xml.parseFromString(input, "text/xml").documentElement;
  if (node.tagName !== "plist") throw new SyntaxError("Expected a plist root");
  const root = { node, next: 0 };
  const top = child(root);
  if (!top || child(root)) throw new SyntaxError("Expected one plist value");
  // The outer array holds the result. Each inner frame advances only after
  // its value (or key/value pair) has a place in the result tree.
  const result = [],
    frames = [];
  function attach(item, owner, key) {
    const type = item.tagName;
    if (type === "key") throw new SyntaxError("Key without a dictionary");
    const value =
      type === "dict"
        ? {}
        : type === "array"
          ? []
          : scalar(item, options.bigint !== false);
    if (key === undefined) owner.push(value);
    else
      Object.defineProperty(owner, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    if (type === "dict" || type === "array")
      frames.push({ node: item, next: 0, value, dict: type === "dict" });
  }
  attach(top, result);
  while (frames.length) {
    const frame = frames[frames.length - 1];
    const item = child(frame);
    if (!item) {
      frames.pop();
      continue;
    }
    if (!frame.dict) attach(item, frame.value);
    else {
      if (item.tagName !== "key")
        throw new SyntaxError("Expected a plist dictionary key");
      const key = scalar(item),
        value = child(frame);
      if (!value) throw new SyntaxError("Missing plist dictionary value");
      attach(value, frame.value, key);
    }
  }
  return result[0];
}

// Apple's reader distinguishes an empty data pair from a self-closing tag.
const writer = stringWriter({
  writer: {
    element(node, format, depth) {
      if (node.name === "data") return true;
      return this._element(node, format, depth);
    },
  },
});
function build(value, options = {}) {
  const doc = create("plist", {
    headless: options.headless,
    writer,
    invalidCharReplacement: options.invalidCharReplacement,
  });
  if (!options.headless) {
    doc.dec("1.0", "UTF-8");
    doc.dtd(
      "-//Apple//DTD PLIST 1.0//EN",
      "http://www.apple.com/DTDs/PropertyList-1.0.dtd",
    );
  }
  doc.att("version", "1.0");
  const active = new Set(),
    stack = [];
  function append(parent, item) {
    switch (typeof item) {
      case "string":
        parent.ele("string", item);
        return;
      case "boolean":
        parent.ele(item ? "true" : "false");
        return;
      case "number":
        parent.ele(Number.isSafeInteger(item) ? "integer" : "real", item);
        return;
      case "bigint":
        parent.ele("integer", integerRange(item));
        return;
      case "object":
        break;
      default:
        throw new TypeError("Unsupported plist value");
    }
    if (item instanceof Date) {
      const stamp = item.toISOString();
      if (stamp.length !== 24)
        throw new RangeError("Expected a four-digit plist year");
      parent.ele(
        "date",
        options.dateMilliseconds && item.getUTCMilliseconds()
          ? stamp
          : stamp.slice(0, 19) + "Z",
      );
    } else if (item instanceof Uint8Array || item instanceof ArrayBuffer) {
      const bytes =
        item instanceof ArrayBuffer
          ? Buffer.from(item)
          : Buffer.from(item.buffer, item.byteOffset, item.byteLength);
      parent.ele("data").raw(bytes.toString("base64"));
    } else {
      if (active.has(item)) throw new TypeError("Circular plist value");
      const array = Array.isArray(item);
      if (
        !array &&
        Object.getPrototypeOf(item) !== null &&
        Object.getPrototypeOf(item) !== Object.prototype
      )
        throw new TypeError("Expected a plist dictionary");
      active.add(item);
      stack.push({
        node: parent.ele(array ? "array" : "dict"),
        item,
        keys: array ? null : Object.keys(item),
        next: 0,
      });
    }
  }
  if (value == null) throw new TypeError("Expected a plist value");
  append(doc, value);
  while (stack.length) {
    const frame = stack[stack.length - 1];
    const { item, node, keys } = frame;
    if (frame.next >= (keys ?? item).length) {
      active.delete(item);
      stack.pop();
      continue;
    }
    const index = frame.next++,
      key = keys ? keys[index] : index;
    const entry = item[key];
    if (entry == null) continue;
    if (keys) node.ele("key", key);
    append(node, entry);
  }
  return doc.end({ ...options, pretty: options.pretty !== false });
}
module.exports = { parse, build };
