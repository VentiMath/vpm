"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const { receiver, pack } = require(
  path.join(path.dirname(require.resolve("vws")), "frames.cjs"),
);
function decode(pieces, max = 1 << 20) {
  const out = [];
  const read = receiver(
    max,
    (op, b) => out.push([op, Buffer.from(b)]),
    (message, code) => out.push(["error", code]),
  );
  for (const piece of pieces) read(Buffer.from(piece));
  return out;
}
test("all splits deliver text, interleaved control and empty data in order", () => {
  const wire = Buffer.from([
    1, 1, 0xe2, 137, 1, 48, 128, 2, 0x82, 0xac, 130, 0,
  ]);
  for (let i = 0; i <= wire.length; i++) {
    assert.deepEqual(decode([wire.subarray(0, i), wire.subarray(i)]), [
      [9, Buffer.from("0")],
      [1, Buffer.from("€")],
      [2, Buffer.alloc(0)],
    ]);
  }
});
test("one byte reads across extended lengths retain exact payload", () => {
  for (const n of [125, 126, 255, 4097, 65535, 65536]) {
    const original = Buffer.alloc(n, 129);
    const packed = pack(2, original);
    const prefix = n < 126 ? 2 : n < 65536 ? 4 : 10;
    assert.equal(packed[1] & 128, 128);
    for (let i = 0; i < n; i++)
      packed[prefix + 4 + i] ^= packed[prefix + (i & 3)];
    assert.deepEqual(packed.subarray(prefix + 4), original);
    const header = packed.subarray(0, prefix);
    header[1] &= 127;
    const parts = [...header].map((c) => [c]);
    for (const byte of original) parts.push([byte]);
    assert.deepEqual(decode(parts), [[2, original]]);
  }
});
test("stop at a bad frame and reject oversized lengths before reading data", () => {
  for (const head of [
    [128, 0],
    [0x81, 128],
    [0xc1, 0],
    [9, 1],
    [0x8a, 126],
    [136, 1, 0],
    [136, 2, 3, 237],
    [129, 126, 0, 2],
    [130, 127, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 129, 0],
  ]) {
    assert.deepEqual(decode([head, [129, 0]]), [["error", 1002]]);
  }
  assert.deepEqual(decode([[129, 2, 0xc0, 0xaf]]), [["error", 1007]]);
  assert.deepEqual(decode([[130, 127, 0, 0, 0, 0, 1, 0, 0, 0]]), [
    ["error", 1009],
  ]);
  assert.deepEqual(decode([[1, 2, 65, 66, 128, 2]], 3), [["error", 1009]]);
  assert.deepEqual(decode([[136, 2, 3, 232, 129, 0]]), [
    [8, Buffer.from([3, 232])],
  ]);
});
test("masking respects sliced inputs and a partial final word", () => {
  for (const n of [
    0, 1, 2, 3, 4, 254, 255, 256, 257, 258, 259, 511, 1025, 65537,
  ]) {
    const src = Buffer.alloc(n + 2, 33);
    for (let i = 0; i < n; i++) src[1 + i] = i % 251;
    const copy = Buffer.from(src);
    const frame = pack(2, src.subarray(1, n + 1));
    const prefix = frame.length - n - 4;
    for (let i = 0; i < n; i++)
      frame[prefix + 4 + i] ^= frame[prefix + (i & 3)];
    assert.deepEqual(frame.subarray(prefix + 4), copy.subarray(1, n + 1));
    assert.deepEqual(src, copy);
  }
});
