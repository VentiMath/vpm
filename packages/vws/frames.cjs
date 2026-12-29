"use strict";
const { randomFillSync } = require("node:crypto");
const { isUtf8 } = require("node:buffer");
const validClose = (n) =>
  Number.isInteger(n) &&
  ((n >= 1000 && n <= 1014 && ![1004, 1005, 1006].includes(n)) ||
    (n >= 3000 && n <= 4999));
function pack(op, payload) {
  const n = payload.length;
  const offset = n < 126 ? 2 : n <= 65535 ? 4 : 10;
  if (op >= 8 && n > 125)
    throw new RangeError("Control frame exceeds 125 bytes");
  const wire = Buffer.allocUnsafe(offset + 4 + n);
  wire[0] = 128 | op;
  wire[1] = 128 | (offset === 2 ? n : offset === 4 ? 126 : 127);
  if (offset === 4) wire.writeUInt16BE(n, 2);
  if (offset === 10) wire.writeBigUInt64BE(BigInt(n), 2);
  randomFillSync(wire, offset, 4);
  // DataView works for sliced inputs and all three header alignments.
  // Read and write in the same byte order to apply four mask bytes at once.
  let i = 0;
  if (n >= 256) {
    const input = new DataView(payload.buffer, payload.byteOffset, n);
    const output = new DataView(wire.buffer, wire.byteOffset, wire.length);
    const key = output.getUint32(offset, true);
    for (; i <= n - 4; i += 4)
      output.setUint32(offset + 4 + i, input.getUint32(i, true) ^ key, true);
  }
  for (; i < n; i++) wire[offset + 4 + i] = payload[i] ^ wire[offset + (i & 3)];
  return wire;
}
// Consume a frame across arbitrary transport chunk boundaries. Grow only
// with bytes received. A declared length never reserves its entire buffer.
function receiver(maximum, deliver, fail) {
  const header = Buffer.allocUnsafe(10),
    emptyFrame = Buffer.alloc(0);
  let need = 2,
    have = 0,
    left = 0,
    opcode = 0,
    finished = false,
    kind = 0,
    total = 0;
  let block,
    used = 0,
    message = [],
    stopped = false;
  function error(reason, code = 1002) {
    stopped = true;
    fail(reason, code);
  }
  function accept(buf) {
    if (opcode === 8) {
      if (buf.length === 1) return error("Incomplete close status");
      if (buf.length >= 2 && !validClose(buf.readUInt16BE(0)))
        return error("Invalid close status");
      if (!isUtf8(buf.subarray(2))) return error("Invalid close reason", 1007);
      stopped = true;
    }
    if (opcode >= 8) return deliver(opcode, buf);
    if (buf.length) message.push(buf);
    if (!finished) return;
    const result =
      message.length === 1 ? message[0] : Buffer.concat(message, total);
    const op = kind;
    kind = total = 0;
    message = [];
    if (op === 1 && !isUtf8(result)) return error("Invalid UTF-8 text", 1007);
    deliver(op, result);
  }
  return function read(chunk) {
    let at = 0;
    while (at < chunk.length && !stopped) {
      if (have < need) {
        const count = Math.min(need - have, chunk.length - at);
        chunk.copy(header, have, at, at + count);
        have += count;
        at += count;
        if (have < need) break;
        const size = header[1] & 127;
        if (need === 2) {
          opcode = header[0] & 15;
          finished = !!(header[0] & 128);
          if (
            header[0] & 112 ||
            header[1] & 128 ||
            ![0, 1, 2, 8, 9, 10].includes(opcode)
          )
            return error("Invalid server frame header");
          if (opcode >= 8) {
            if (!finished || size > 125) return error("Invalid control frame");
          } else {
            if (opcode === 0 ? !kind : !!kind)
              return error("Unexpected continuation sequence");
            if (opcode) kind = opcode;
          }
          if (size >= 126) {
            need = size === 126 ? 4 : 10;
            continue;
          }
        }
        left = size;
        if (size === 126) {
          left = header.readUInt16BE(2);
          if (left < 126) return error("Noncanonical length");
        }
        if (size === 127) {
          if (header[2] & 128) return error("Invalid 64-bit length");
          left = Number(header.readBigUInt64BE(2));
          if (left < 65536) return error("Noncanonical length");
        }
        if (opcode < 8) {
          if (left > maximum - total || message.length >= 16384)
            return error("Message limit exceeded", 1009);
          total += left;
        }
      }
      let data = emptyFrame;
      if (left) {
        const count = Math.min(left, chunk.length - at);
        if (!count) break;
        // Most messages arrive in a single read. Split frames grow by
        // doubling instead of retaining an array of arbitrary-sized chunks.
        if (!block && count === left) data = chunk.subarray(at, at + count);
        else {
          if (!block || block.length < used + count) {
            const next = Buffer.allocUnsafe(
              Math.min(used + left, Math.max(256, used * 2, used + count)),
            );
            if (block) block.copy(next, 0, 0, used);
            block = next;
          }
          chunk.copy(block, used, at, at + count);
          used += count;
        }
        at += count;
        left -= count;
        if (left) continue;
        if (block) {
          data = block;
          block = undefined;
          used = 0;
        }
      }
      have = 0;
      need = 2;
      accept(data);
    }
  };
}
module.exports = { pack, receiver, validClose };
