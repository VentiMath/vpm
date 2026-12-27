"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Transform, Readable, Writable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const through = require("vthrough2");
async function run(stream, values) {
  const received = [];
  await pipeline(
    Readable.from(values),
    stream,
    new Writable({
      objectMode: true,
      write(value, _, done) {
        received.push(value);
        done();
      },
    }),
  );
  return received;
}
test("callable CommonJS, default and named imports share native transforms", async () => {
  const esm = await import("vthrough2");
  assert.equal(through, through.default);
  assert.equal(through, esm.default);
  assert.equal(through, esm.transform);
  assert.equal(through.obj, esm.objectTransform);
  assert.equal(through.ctor, esm.transformer);
  assert.ok(through() instanceof Transform);
  assert.equal(through().readableHighWaterMark, 16384);
  assert.equal(through.obj().writableHighWaterMark, 16);
  assert.deepEqual(await run(through(), ["α", Buffer.from("ß")]), [
    Buffer.from("α"),
    Buffer.from("ß"),
  ]);
});
test("ADB handlers consume decoded bytes and can suppress the entire output", async () => {
  const seen = [];
  const stream = through((bytes, encoding, done) => {
    assert.ok(Buffer.isBuffer(bytes));
    seen.push([bytes.toString(), encoding]);
    done();
  });
  assert.deepEqual(await run(stream, ["Demo 📱", "device offline"]), []);
  assert.deepEqual(seen, [
    ["Demo 📱", "buffer"],
    ["device offline", "buffer"],
  ]);
});
test("callable and constructible factories isolate options and per-stream state", async () => {
  const preset = { objectMode: true, prefix: "A" };
  const Counter = through.ctor(
    preset,
    function (value, _, done) {
      this.count = (this.count ?? 0) + 1;
      this.push(this.options.prefix + value);
      done();
    },
    function (done) {
      done(null, this.count);
    },
  );
  const a = Counter(),
    b = new Counter({ prefix: "B", readableHighWaterMark: 2 });
  assert.equal(b.readableHighWaterMark, 2);
  assert.deepEqual(await Promise.all([run(a, [0, 1]), run(b, [2])]), [
    ["A0", "A1", 2],
    ["B2", 1],
  ]);
  assert.equal(preset.prefix, "A");
  assert.notEqual(a.options, b.options);
});
test("async mapper and finalizer retain order, false and zero", async () => {
  const s = through.obj(
    async (v) => (v === 1 ? undefined : v),
    async () => false,
  );
  assert.deepEqual(await run(s, [0, 1, 2]), [0, 2, false]);
});
test("transform, flush and async errors reach the pipeline", async () => {
  const err = new Error("closed");
  for (const stream of [
    through((_, enc, cb) => cb(err)),
    through(
      (c, e, cb) => cb(),
      (cb) => cb(err),
    ),
    through(async () => {
      throw err;
    }),
  ])
    await assert.rejects(run(stream, ["msg"]), (e) => e === err);
  assert.throws(() => through(async function* () {}), /Generator/);
});
test("a slow sink keeps callback work serialized", async () => {
  const values = Array.from({ length: 140 }, (_, i) => i);
  const output = [];
  let pending = false;
  await pipeline(
    Readable.from(values),
    through.obj({ highWaterMark: 1 }, (n, e, done) => {
      assert.equal(pending, false);
      pending = true;
      setImmediate(() => {
        pending = false;
        done(null, n);
      });
    }),
    new Writable({
      objectMode: true,
      highWaterMark: 1,
      write(n, e, cb) {
        output.push(n);
        setImmediate(cb);
      },
    }),
  );
  assert.deepEqual(output, values);
});
