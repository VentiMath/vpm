"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const crc = require("vbuffer-crc32");
test("CJS and ESM agree on IEEE CRC32 and big-endian output", async () => {
  const esm = await import("vbuffer-crc32");
  assert.equal(esm.default, crc);
  assert.equal(esm.unsigned, crc.unsigned);
  assert.equal(esm.signed, crc.signed);
  assert.equal(crc.unsigned(""), 0);
  assert.equal(crc.unsigned("123456789"), 0xcbf43926);
  assert.equal(crc.signed("123456789"), -873187034);
  assert.deepEqual(crc("123456789"), Buffer.from("cbf43926", "hex"));
});
test("UTF-8 and byte slices include exactly the specified bytes", () => {
  const name = "Payload/練習📱.app/";
  const padded = Buffer.from("x" + name + "wrong");
  const view = new Uint8Array(
    padded.buffer,
    padded.byteOffset + 1,
    Buffer.byteLength(name),
  );
  const expected = crc(name);
  assert.deepEqual(crc(view), expected);
  assert.deepEqual(
    crc(new DataView(view.buffer, view.byteOffset, view.byteLength)),
    expected,
  );
  assert.deepEqual(
    crc(new Uint16Array([1, 1024])),
    crc(new Uint8Array(new Uint16Array([1, 1024]).buffer)),
  );
});
test("all continuation forms work across every byte cut, including empty updates", () => {
  const input = Buffer.from("Hello 🖼️.png");
  const expected = crc(input);
  for (let i = 0; i <= input.length; i++) {
    const left = input.subarray(0, i),
      right = input.subarray(i);
    const seed = crc(left);
    const frame = Uint8Array.of(0, ...seed, 123);
    for (const prev of [
      seed,
      crc.unsigned(left),
      crc.signed(left),
      frame.subarray(1, 5),
      new DataView(frame.buffer, 1, 4),
    ]) {
      assert.deepEqual(crc(right, prev), expected);
    }
  }
  assert.equal(crc.unsigned("", -1), 4294967295);
});
test("numeric input hashes the requested number of zero bytes", () => {
  for (const n of [0, 1, 65535, 65536, 65537, 200000])
    assert.deepEqual(crc(n, 42), crc(Buffer.alloc(n), 42));
});
test("invalid inputs and ambiguous previous values are rejected", () => {
  for (const v of [-1, 1.5, Infinity, NaN, 2 ** 32])
    assert.throws(() => crc(v), RangeError);
  for (const v of [new ArrayBuffer(6), [], null])
    assert.throws(() => crc(v), TypeError);
  for (const prev of [
    new Uint8Array(3),
    new Uint8Array(5),
    {},
    1.5,
    2 ** 32,
    -2147483649,
  ])
    assert.throws(() => crc("data", prev));
});
