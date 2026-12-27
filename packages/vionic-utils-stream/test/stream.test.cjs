"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const { Writable, Readable } = require("node:stream"),
  { pipeline, finished } = require("node:stream/promises");
const api = require("vionic-utils-stream"),
  W = api.WritableStreamBuffer;
test("node writable with identical package entries", async () => {
  const esm = await import("vionic-utils-stream");
  assert.equal(esm.default, api);
  assert.equal(esm.WritableStreamBuffer, W);
  const sink = new W();
  assert.ok(sink instanceof Writable);
  assert.ok(Buffer.isBuffer(sink.consume()));
  sink.end("output");
  await finished(sink);
  assert.equal(sink.consume().toString(), "output");
  assert.equal(sink.size, 0);
});
test("split multi-byte output and binary data stay exact with backpressure", async () => {
  const bytes = Buffer.concat([
    Buffer.from("pod install ✅ 東京\n".repeat(50)),
    Buffer.from([0, 255, 0]),
  ]);
  const sink = new W({ allocSize: 0, growSize: 0, highWaterMark: 3 });
  await pipeline(Readable.from([...bytes].map((n) => Buffer.of(n))), sink);
  assert.equal(sink.size, bytes.length);
  assert.deepEqual(sink.consume(), bytes);
  assert.deepEqual(sink.consume(), Buffer.alloc(0));
});
test("compaction and growth preserve unread bytes and earlier results", () => {
  const sink = new W({ allocSize: 8, growSize: 2 });
  const source = Buffer.from("abc12345");
  sink.write(source);
  source.fill(0);
  const prefix = sink.consume(5);
  assert.equal(sink.size, 3);
  sink.write("XYZ");
  const other = sink.consume(1);
  sink.write("new bytes".repeat(10));
  assert.equal(prefix.toString(), "abc12");
  assert.equal(other.toString(), "3");
  assert.equal(sink.consume().toString(), "45XYZ" + "new bytes".repeat(10));
});
test("owned snapshots survive both full drains and input reuse", () => {
  const sink = new W({ allocSize: 4 });
  const source = new Uint8Array([88, 89, 90, 33]);
  sink.write(source);
  source.fill(0);
  const owned = sink.consume();
  sink.write("more");
  assert.equal(owned.toString(), "XYZ!");
  owned.fill(0);
  assert.equal(sink.consume().toString(), "more");
});
test("bad bounds reject before changing the readable byte count", () => {
  const sink = new W();
  sink.write("abcd");
  for (const count of [-1, 1.5, 5, Infinity, NaN, "2", null, 2 ** 40]) {
    assert.throws(() => sink.consume(count), RangeError);
    assert.equal(sink.size, 4);
  }
  assert.deepEqual(sink.consume(0), Buffer.alloc(0));
  assert.equal(sink.consume().toString(), "abcd");
  assert.throws(() => new W({ allocSize: -1 }), RangeError);
  assert.throws(() => new W({ objectMode: true }), TypeError);
});
test("corked and explicitly encoded writes preserve byte boundaries", async () => {
  const sink = new W({ decodeStrings: false });
  sink.cork();
  sink.write("00ff", "hex");
  sink.write("T0s=", "base64");
  sink.uncork();
  sink.end("é", "utf8");
  await finished(sink);
  assert.deepEqual(sink.consume(), Buffer.from([0, 255, 79, 75, 195, 169]));
});
test("long sequences of partial reads match a simple byte queue", () => {
  const sink = new W({ allocSize: 3, growSize: 8 });
  let expected = Buffer.alloc(0),
    seed = 341;
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed;
  }
  for (let i = 0; i < 4000; i++) {
    if (!expected.length || next() % 3) {
      const piece = Buffer.alloc(next() % 128, i % 256);
      sink.write(piece);
      expected = Buffer.concat([expected, piece]);
    } else {
      const n = next() % (expected.length + 1);
      assert.deepEqual(sink.consume(n), expected.subarray(0, n));
      expected = expected.subarray(n);
    }
    assert.equal(sink.size, expected.length);
  }
  assert.deepEqual(sink.consume(), expected);
});

test("default capture owns its first chunk across repeated drains", () => {
  const s = new W();
  assert.equal(s.consume().length, 0);
  for (const n of [1, 5, 32, 4096, 131072]) {
    const chunk = Buffer.alloc(n, 65);
    s.write(chunk);
    chunk.fill(0);
    const drained = s.consume();
    s.write("Z");
    assert.equal(s.consume().toString(), "Z");
    assert.deepEqual(drained, Buffer.alloc(n, 65));
  }
});
