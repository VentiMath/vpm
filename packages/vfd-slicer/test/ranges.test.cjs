"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { once } = require("node:events");
const { finished } = require("node:stream/promises");
const api = require("vfd-slicer");
function read(source, at, size) {
  const out = Buffer.alloc(size + 2, 0xff);
  return new Promise((resolve, reject) => {
    source.read(out, 1, size, at, (e, n, b) => {
      if (e) reject(e);
      else resolve({ n, b, same: b === out });
    });
  });
}
const bytes = fs.readFileSync(__filename);
test("CJS and ESM share the exact byte view, report partial reads and stop at EOF", async () => {
  const esm = await import("vfd-slicer");
  assert.equal(esm.default, api);
  const src = esm.createFromBuffer(
    new DataView(Uint8Array.of(0, 1, 2, 3, 4, 5).buffer, 1, 4),
  );
  assert.ok(src instanceof esm.BufferSlicer);
  assert.deepEqual(await read(src, 2, 6), {
    n: 2,
    b: Buffer.of(255, 3, 4, 255, 255, 255, 255, 255),
    same: true,
  });
  for (const at of [4, 6]) assert.equal((await read(src, at, 3)).n, 0);
});
test("stream end is exclusive, chunks are bounded, UTF-8 survives byte splitting", async () => {
  const src = api.createFromBuffer(Buffer.from("a📱b"), { maxChunkSize: 1 });
  const sizes = [];
  const stream = src.createReadStream({ start: 1, end: 5 });
  stream.on("data", (chunk) => sizes.push(chunk.length));
  await finished(stream);
  assert.deepEqual(sizes, [1, 1, 1, 1]);
  let str = "";
  for await (const s of src.createReadStream({
    start: 1,
    end: 5,
    encoding: "utf8",
  }))
    str += s;
  assert.equal(str, "📱");
  assert.equal(src.refCount, 0);
});
test("multiple active slices release one auto-closing file only when both finish", async () => {
  const src = new api.FdSlicer(fs.openSync(__filename, "r"), {
    autoClose: true,
  });
  const closed = once(src, "close");
  const first = src.createReadStream({ start: 0, end: 16 });
  const second = src.createReadStream({ start: 16, end: 32, highWaterMark: 3 });
  const collect = async (s) => {
    const out = [];
    for await (const b of s) out.push(b);
    return Buffer.concat(out);
  };
  assert.deepEqual(await collect(first), bytes.subarray(0, 16));
  assert.equal(src.refCount, 1);
  assert.deepEqual(await collect(second), bytes.subarray(16, 32));
  await closed;
  assert.equal(src.refCount, 0);
  assert.throws(() => src.ref(), /closing/);
  assert.throws(() => src.unref(), /reference/);
});
test("destroying active and queued streams preserves all accepted positional reads", async () => {
  const src = api.createFromFd(fs.openSync(__filename, "r"), {
    autoClose: true,
  });
  let closeCount = 0;
  src.on("close", () => closeCount++);
  src.ref();
  const closed = once(src, "close");
  const work = Array.from({ length: 40 }, (_, i) => read(src, i, 4));
  for (let i = 0; i < 16; i++) {
    const s = src.createReadStream({ highWaterMark: 1 });
    s.read(0);
    s.destroy();
    s.destroy();
  }
  src.unref();
  const result = await Promise.all(work);
  result.forEach(({ n, b }, i) => {
    assert.equal(n, 4);
    assert.deepEqual(b.subarray(1, 5), bytes.subarray(i, i + 4));
  });
  await closed;
  assert.equal(closeCount, 1);
});
test("file reads and streams stop at a short last block, externally owned descriptors stay open", async () => {
  const fd = fs.openSync(__filename, "r");
  try {
    const src = api.createFromFd(fd);
    assert.equal((await read(src, bytes.length - 3, 10)).n, 3);
    const chunks = [];
    for await (const c of src.createReadStream({
      start: bytes.length - 3,
      end: bytes.length + 10,
    }))
      chunks.push(c);
    assert.deepEqual(Buffer.concat(chunks), bytes.subarray(-3));
    assert.equal(fs.fstatSync(fd).size, bytes.length);
  } finally {
    fs.closeSync(fd);
  }
});
test("invalid ranges do not acquire references", () => {
  const src = api.createFromBuffer(bytes);
  for (const options of [{ start: -2 }, { end: NaN }, { start: 1, end: 0 }])
    assert.throws(() => src.createReadStream(options), RangeError);
  assert.throws(() => src.read(Buffer.alloc(1), 0, 2, 0, () => {}), RangeError);
  assert.equal(src.refCount, 0);
});
