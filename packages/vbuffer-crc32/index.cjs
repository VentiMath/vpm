"use strict";
const { crc32: update } = require("node:zlib");
const { Buffer } = require("node:buffer");
let zeroBlock;
function initial(previous) {
  if (previous == null) return 0;
  if (typeof previous === "number") {
    if (
      !Number.isInteger(previous) ||
      previous < -2147483648 ||
      previous > 4294967295
    )
      throw new RangeError("Expected a 32-bit checksum");
    return previous >>> 0;
  }
  if (!ArrayBuffer.isView(previous) || previous.byteLength !== 4)
    throw new TypeError("Expected four checksum bytes");
  return new DataView(previous.buffer, previous.byteOffset, 4).getUint32(0);
}
function unsigned(input, previous) {
  const seed = previous === undefined ? 0 : initial(previous);
  if (typeof input === "string" || ArrayBuffer.isView(input))
    return update(input, seed);
  if (typeof input !== "number")
    throw new TypeError("Expected text, a byte view or a zero count");
  if (!Number.isInteger(input) || input < 0 || input > 4294967295)
    throw new RangeError("Invalid zero count");
  // Legacy numeric inputs represent zero-filled buffers. Bound scratch
  // memory independently of that count.
  if (input === 0) return seed;
  zeroBlock ??= Buffer.alloc(65536);
  let value = seed;
  while (input >= zeroBlock.length) {
    value = update(zeroBlock, value);
    input -= zeroBlock.length;
  }
  return input ? update(zeroBlock.subarray(0, input), value) : value;
}
function signed(input, previous) {
  return unsigned(input, previous) | 0;
}
function crc32(input, previous) {
  const value = unsigned(input, previous);
  const bytes = Buffer.allocUnsafe(4);
  bytes.writeUInt32BE(value);
  return bytes;
}
module.exports = Object.assign(crc32, { unsigned, signed });
