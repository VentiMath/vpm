"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Readable, Writable } = require("node:stream");
const { finished, pipeline } = require("node:stream/promises");
const split = require("vsplit2");

async function collect(lines, ...chunks) {
  const records = [];
  lines.on("data", (v) => records.push(v));
  const done = finished(lines);
  for (const part of chunks) lines.write(part);
  lines.end();
  await done;
  return records;
}
test("common entry points, blank lines, lone CR and unterminated output", async () => {
  assert.equal((await import("vsplit2")).default, split);
  assert.deepEqual(await collect(split(), ""), []);
  assert.deepEqual(await collect(split(), "\r", "\n\nA\rB\r", "\nC\r"), [
    "",
    "",
    "A\rB",
    "C\r",
  ]);
  assert.deepEqual(await collect(split(), "x\n"), ["x"]);
  assert.deepEqual(await collect(split(/\n/), "x\r\n"), ["x\r"]);
});
test("the decoder carries multibyte characters and flushes incomplete input", async () => {
  const bytes = Buffer.from("🖥️\r\n設定\né");
  const pieces = Array.from(bytes, (b) => Uint8Array.of(b));
  assert.deepEqual(
    await collect(split(/\r?\n/), ...pieces, Buffer.from([0xe2, 0x82])),
    ["🖥️", "設定", "é�"],
  );
});
test("CRLF, blank lines and length limits are independent of packet boundaries", async () => {
  const input = Buffer.from("📱\r\nA\nabc\n\n12\r\nx\r\ry\nz\r");
  for (let i = 0; i <= input.length; i++) {
    const pieces = [input.subarray(0, i), input.subarray(i)];
    const opts = { maxLength: 2, skipOverflow: true };
    assert.deepEqual(await collect(split(opts), ...pieces), [
      "📱",
      "A",
      "",
      "12",
      "z\r",
    ]);
    await assert.rejects(
      collect(split({ maxLength: 2 }), ...pieces),
      /maximum buffer/,
    );
  }
  assert.deepEqual(
    await collect(
      split({ maxLength: 0, skipOverflow: true }),
      "\r",
      "\na\n\nb",
    ),
    ["", ""],
  );
  await assert.rejects(
    collect(split({ maxLength: 1 }), "A\r"),
    /maximum buffer/,
  );
  assert.throws(() => split({ maxLength: -1 }), RangeError);
});
test("mappers skip only undefined and propagate errors on complete or trailing lines", async () => {
  assert.deepEqual(
    await collect(
      split("|", (s) => (s === "-" ? undefined : Number(s))),
      "0|-|3|4",
    ),
    [0, 3, 4],
  );
  for (const fail of ["bad\n", "bad"]) {
    const err = new Error("invalid input");
    await assert.rejects(
      collect(
        split(() => {
          throw err;
        }),
        fail,
      ),
      (e) => e === err,
    );
  }
  await assert.rejects(
    collect(
      split(() => null),
      "1\n",
    ),
    /undefined/,
  );
  assert.throws(() => split(/[,;]/), TypeError);
  assert.throws(() => split(""), TypeError);
});
test("a delayed reader receives a large burst in order without queuing the whole write", async () => {
  const rows = Array.from({ length: 800 }, (_, i) => String(i));
  const stream = split({ readableHighWaterMark: 1 });
  const records = [];
  await pipeline(
    Readable.from([Buffer.from(rows.join("\r\n")), "\nnext\nend"]),
    stream,
    new Writable({
      objectMode: true,
      highWaterMark: 1,
      write(data, enc, done) {
        records.push(data);
        setImmediate(done);
      },
    }),
  );
  assert.deepEqual(records, [...rows, "next", "end"]);
});
test("destroying a backpressured stream settles the partial write", async () => {
  const stream = split({ readableHighWaterMark: 1 });
  const result = new Promise((resolve) => stream.write("a\nb\nc\n", resolve));
  assert.equal(stream.readableLength, 1);
  stream.destroy();
  assert.equal((await result).code, "ERR_STREAM_DESTROYED");
});
