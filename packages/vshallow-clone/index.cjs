"use strict";
const kind = require("vkind-of");
const { Buffer } = require("node:buffer");

// These are the numeric views shared by the 3.x API. Select a local
// constructor by element type, even for subclasses and foreign realms.
const views = new Map();
for (const View of [
  Float32Array,
  Float64Array,
  Int8Array,
  Int16Array,
  Int32Array,
  Uint8Array,
  Uint8ClampedArray,
  Uint16Array,
  Uint32Array,
]) {
  views.set(View.prototype, View);
  views.set(View.name.toLowerCase(), View);
}

function copyView(input) {
  const proto = Object.getPrototypeOf(input);
  if (proto === Buffer.prototype) return Buffer.from(input);
  let View = views.get(proto);
  if (!View) {
    const label = kind(input);
    if (label === "buffer") return Buffer.from(input);
    View = views.get(label);
    if (!View) return input;
  }
  return new View(input.buffer, input.byteOffset, input.length);
}

function copyArray(input) {
  const size = input.length;
  // Native slice is safe for local arrays with no constructor override.
  if (
    size <= 65536 &&
    Object.getPrototypeOf(input) === Array.prototype &&
    !Object.hasOwn(input, "constructor")
  )
    return Array.prototype.slice.call(input);
  const output = new Array(size);
  // A sparse array can have a very large length and only a few entries.
  if (size > 65536) {
    for (const key of Object.getOwnPropertyNames(input)) {
      const index = key >>> 0;
      if (index < size && String(index) === key) output[index] = input[key];
    }
  } else {
    for (let i = 0; i < size; i++)
      if (Object.hasOwn(input, i)) output[i] = input[i];
  }
  return output;
}

function shallowClone(input) {
  if (input === null || typeof input !== "object") return input;
  if (Array.isArray(input)) return copyArray(input);
  if (ArrayBuffer.isView(input)) return copyView(input);
  switch (kind(input)) {
    case "regexp": {
      const pattern = new RegExp(input);
      pattern.lastIndex = input.lastIndex;
      return pattern;
    }
    case "object":
      return { ...input };
    case "date":
      return new Date(Date.prototype.getTime.call(input));
    case "arraybuffer":
      return new Uint8Array(new Uint8Array(input)).buffer;
    case "map":
      return new Map(input);
    case "set":
      return new Set(input);
    case "symbol":
      return Object(Symbol.prototype.valueOf.call(input));
    case "error":
      return Object.create(input);
    default:
      return input;
  }
}
module.exports = shallowClone;
