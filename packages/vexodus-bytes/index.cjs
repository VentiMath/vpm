"use strict";
// Encoding names and labels from the WHATWG Encoding Standard.
// See WHATWG-LICENSE.txt and tools/labels.cjs.
const { TextEncoder, TextDecoder: Decoder } = globalThis;
const canonical = Object.create(null);
for (const [name, group] of Object.entries(require("./labels.json"))) {
  for (const label of group.split(" ")) canonical[label] = name;
}
const longest = Math.max(...Object.keys(canonical).map((k) => k.length));
function space(c) {
  return c === 32 || c === 9 || c === 10 || c === 12 || c === 13;
}
function labelToName(value) {
  if (value === "UTF-8" || value === "utf-8" || value === "utf8")
    return "UTF-8";
  if (typeof value !== "string") value = String(value);
  // Only ASCII whitespace is ignorable. Reject non-ASCII before case
  // conversion to avoid folding e.g. the Kelvin sign into an ASCII k.
  if (value.length <= longest) {
    const found = canonical[value];
    if (found) return found;
  }
  let left = 0,
    right = value.length;
  while (left < right && space(value.charCodeAt(left))) left++;
  while (right > left && space(value.charCodeAt(right - 1))) right--;
  if (right - left > longest) return null;
  const token = value.slice(left, right);
  if (/[^\x00-\x7f]/.test(token)) return null;
  return canonical[token.toLowerCase()] ?? null;
}
function normalizeEncoding(label) {
  return labelToName(label)?.toLowerCase() ?? null;
}
const size = Object.getOwnPropertyDescriptor(
  ArrayBuffer.prototype,
  "byteLength",
).get;
const sharedSize =
  typeof SharedArrayBuffer === "function"
    ? Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")
        .get
    : null;
function bytes(value) {
  if (value instanceof Uint8Array) return value;
  if (ArrayBuffer.isView(value))
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  // Brand-check buffers from a different realm without accepting ordinary
  // arrays or lengths, either of which would allocate unrelated data.
  try {
    size.call(value);
  } catch (err) {
    if (!sharedSize) throw err;
    sharedSize.call(value);
  }
  return new Uint8Array(value);
}
function bom(data) {
  switch (data[0]) {
    case 0xef:
      return data[1] === 0xbb && data[2] === 0xbf ? "utf-8" : null;
    case 0xfe:
      return data[1] === 0xff ? "utf-16be" : null;
    case 0xff:
      return data[1] === 0xfe ? "utf-16le" : null;
    default:
      return null;
  }
}
function getBOMEncoding(source) {
  return bom(bytes(source));
}
function decoderLabel(label) {
  const name = normalizeEncoding(label);
  if (!name || name === "replacement") throw new RangeError("Unknown encoding");
  return name;
}
class TextDecoder extends Decoder {
  constructor(label = "utf-8", options) {
    super(decoderLabel(label), options);
  }
}
// Only completed, non-streaming calls share the decoder. A streaming caller
// constructs its own TextDecoder with independent pending bytes and options.
const utf8 = new Decoder("utf-8");
const single = new Map();
function legacyHookDecode(source, label = "utf-8") {
  const data = bytes(source);
  const signature = bom(data);
  if (!signature && (label === "UTF-8" || label === "utf-8"))
    return utf8.decode(data);
  const name = signature ?? normalizeEncoding(label);
  if (name === "utf-8") return utf8.decode(data);
  if (!name) throw new RangeError("Unknown encoding");
  if (name === "replacement") return data.length ? "\ufffd" : "";
  let decoder = single.get(name);
  if (!decoder) {
    decoder = new Decoder(name);
    single.set(name, decoder);
  }
  // Pass through the BOM so the decoder consumes exactly one signature.
  return decoder.decode(data);
}
module.exports = {
  getBOMEncoding,
  labelToName,
  normalizeEncoding,
  legacyHookDecode,
  TextDecoder,
  TextEncoder,
};
