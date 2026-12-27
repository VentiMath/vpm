"use strict";
const { Buffer, isAscii } = require("node:buffer");
const maxObjectSize = 100_000_000;
const maxObjectCount = 1_000_000;
const maxExpandedObjectCount = 1_000_000;
const magic = Buffer.from("bplist00");
const epoch = Date.UTC(2001, 0, 1);
class UID {
  constructor(value) {
    this.UID = value;
  }
}

function invalid(reason) {
  throw new RangeError("Invalid binary plist: " + reason);
}
function limit(value, ceiling) {
  if (value === undefined) return ceiling;
  if (!Number.isSafeInteger(value) || value < 1 || value > ceiling)
    throw new RangeError("Invalid plist limit");
  return value;
}
// Numbers used as byte positions, sizes or indices must remain exact.
function position(data, at, width) {
  if (width === 1) return data[at];
  if (width === 2) return data.readUInt16BE(at);
  if (width === 4) return data.readUInt32BE(at);
  if (width <= 6) return data.readUIntBE(at, width);
  const n =
    data.readUIntBE(at, width - 4) * 4294967296 +
    data.readUInt32BE(at + width - 4);
  if (!Number.isSafeInteger(n)) invalid("index outside exact range");
  return n;
}
function boundaries(data, start, count, width) {
  const offsets = new Uint32Array(count + 1);
  let ordered = true;
  for (let i = 0; i < count; i++) {
    const at = position(data, start + i * width, width);
    if (at < 8 || at >= start) invalid("object offset");
    if (i && at <= offsets[i - 1]) ordered = false;
    offsets[i] = at;
  }
  offsets[count] = start;
  if (ordered) return { offsets, ends: offsets.subarray(1) };
  // Object IDs can appear in a different order from the payloads.
  const indices = Uint32Array.from({ length: count }, (_, i) => i);
  indices.sort((a, b) => offsets[a] - offsets[b]);
  const ends = new Uint32Array(count);
  let next = start;
  for (let i = count - 1; i >= 0; i--) {
    const id = indices[i];
    if (offsets[id] === next) invalid("duplicate offset");
    ends[id] = next;
    next = offsets[id];
  }
  return { offsets, ends };
}

// native-run logs the entire returned tuple via JSON.stringify. Keep
// integer values exact in memory and stringify large integers as text
// only for that JSON representation.
function printable(value) {
  if (typeof value === "bigint") return String(value);
  if (
    value === null ||
    typeof value !== "object" ||
    Buffer.isBuffer(value) ||
    value instanceof Date
  )
    return value;
  if (Array.isArray(value)) return value.map(printable);
  return Object.fromEntries(
    Object.keys(value).map((key) => [key, printable(value[key])]),
  );
}
function tupleJSON() {
  return this.map(printable);
}

function parseBuffer(input, options = {}) {
  if (!(input instanceof Uint8Array))
    throw new TypeError("Expected a Buffer or Uint8Array");
  const data = Buffer.isBuffer(input)
    ? input
    : Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  let bytes = limit(options.maxObjectSize, maxObjectSize);
  let remaining = limit(options.maxExpandedObjectCount, maxExpandedObjectCount);
  const capacity = limit(options.maxObjectCount, maxObjectCount);
  if (data.length > bytes) invalid("input size limit");
  if (data.length < 42 || !data.subarray(0, 8).equals(magic)) invalid("header");
  const trailer = data.length - 32;
  const offsetWidth = data[trailer + 6],
    refWidth = data[trailer + 7];
  if (!offsetWidth || !refWidth || offsetWidth > 8 || refWidth > 8)
    invalid("index width");
  const count = position(data, trailer + 8, 8);
  const root = position(data, trailer + 16, 8);
  const table = position(data, trailer + 24, 8);
  if (!count || count > capacity || root >= count)
    invalid("object count or root");
  if (table < 8 + count || trailer - table !== count * offsetWidth)
    invalid("offset table");
  const { offsets, ends } = boundaries(data, table, count, offsetWidth);
  const active = new Uint8Array(count);
  remaining--; // Reserve the root visit.
  let wide = false;
  function exact(value) {
    const n = Number(value);
    if (Number.isSafeInteger(n)) return n;
    wide = true;
    return value;
  }
  function read(id, depth) {
    if (id >= count) invalid("object reference");
    if (active[id]) invalid("cyclic reference");
    if (depth > 256) invalid("nesting limit");
    let pos = offsets[id];
    const end = ends[id],
      tag = data[pos++],
      kind = tag >> 4,
      info = tag & 15;
    const available = end - pos;
    if (tag === 0) return null;
    if (tag === 8 || tag === 9) return tag === 9;
    if (kind === 1) {
      const width = 2 ** info;
      if (width > available || width > 16) invalid("integer width");
      if (width <= 4) return position(data, pos, width);
      const high = data.readBigInt64BE(pos);
      return exact(
        width === 8 ? high : (high << 64n) + data.readBigUInt64BE(pos + 8),
      );
    }
    if (tag === 0x22 && available >= 4) return data.readFloatBE(pos);
    if (tag === 0x23 && available >= 8) return data.readDoubleBE(pos);
    if (tag === 0x33 && available >= 8) {
      const value = new Date(epoch + data.readDoubleBE(pos) * 1000);
      if (!Number.isFinite(value.getTime())) invalid("date");
      return value;
    }
    if (kind === 8) {
      const width = info + 1;
      if (width > available || width > 8) invalid("UID width");
      if (width <= 6) return new UID(position(data, pos, width));
      let n = 0n;
      for (let i = 0; i < width; i++) n = (n << 8n) | BigInt(data[pos + i]);
      return new UID(exact(n));
    }
    if (kind !== 4 && kind !== 5 && kind !== 6 && kind !== 10 && kind !== 13)
      invalid("unsupported or truncated object");
    let length = info;
    if (info === 15) {
      if (pos >= end || data[pos] < 16 || data[pos] > 19)
        invalid("length marker");
      const width = 2 ** (data[pos++] & 15);
      if (width > end - pos) invalid("length field");
      length = position(data, pos, width);
      pos += width;
    }
    if (kind <= 6) {
      const size = kind === 6 ? length * 2 : length;
      if (size > end - pos) invalid("truncated value");
      if ((bytes -= size) < 0) invalid("expanded payload limit");
      const view = data.subarray(pos, pos + size);
      if (kind === 4) return Buffer.from(view);
      if (kind === 6) return Buffer.from(view).swap16().toString("utf16le");
      if (!isAscii(view)) invalid("non-ASCII byte");
      return view.toString("ascii");
    }
    // References in dictionaries are two parallel runs, keys first.
    const refs = kind === 13 ? length * 2 : length;
    if (refs > remaining) invalid("expansion limit");
    if (refs * refWidth > end - pos) invalid("truncated references");
    // Charge all siblings before allocating the result. This bounds
    // pending containers too, even if the first child is itself large.
    remaining -= refs;
    active[id] = 1;
    const result = kind === 10 ? new Array(length) : {};
    for (let i = 0; i < length; i++) {
      const cursor = pos + i * refWidth;
      const entry = read(position(data, cursor, refWidth), depth + 1);
      if (kind === 10) result[i] = entry;
      else {
        if (typeof entry !== "string") invalid("non-string key");
        const value = read(
          position(data, cursor + length * refWidth, refWidth),
          depth + 1,
        );
        if (entry === "__proto__")
          Object.defineProperty(result, entry, {
            value,
            enumerable: true,
            configurable: true,
            writable: true,
          });
        else result[entry] = value;
      }
    }
    active[id] = 0;
    return result;
  }
  const result = [read(root, 0)];
  if (wide) Object.defineProperty(result, "toJSON", { value: tupleJSON });
  return result;
}
module.exports = {
  parseBuffer,
  UID,
  maxObjectSize,
  maxObjectCount,
  maxExpandedObjectCount,
};
