"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("../fixture.cjs");
const { checkArchives } = require("../archive.cjs");
const fs = require("node:fs");
const installed = require("fd-slicer"),
  vpm = candidate("vfd-slicer");
const data = fs.readFileSync(__filename);
async function snapshot(source, start, length) {
  const target = Buffer.alloc(length + 7, 0xee);
  const count = await new Promise((resolve, reject) =>
    source.read(target, 3, length, start, (error, n) =>
      error ? reject(error) : resolve(n),
    ),
  );
  const chunks = [];
  await new Promise((resolve, reject) =>
    source
      .createReadStream({ start, end: start + length, highWaterMark: 17 })
      .on("data", (c) => chunks.push(c))
      .once("end", resolve)
      .once("error", reject),
  );
  return { count, target, body: Buffer.concat(chunks) };
}
async function check() {
  const fd = fs.openSync(__filename, "r");
  try {
    let total = 0;
    for (const file of [false, true]) {
      const make = (api) =>
        file
          ? api.createFromFd(fd)
          : api.createFromBuffer(data, { maxChunkSize: 19 });
      const a = make(installed),
        b = make(vpm);
      for (let i = 0; i < 128; i++) {
        const start = (i * 113) % data.length,
          length = Math.min(1 + ((i * 13) % 513), data.length - start);
        const expected = await snapshot(a, start, length);
        assert.deepEqual(expected.body, data.subarray(start, start + length));
        assert.deepEqual(await snapshot(b, start, length), expected);
        total++;
      }
    }
    console.log(total, "file and memory range comparisons matched");
  } finally {
    fs.closeSync(fd);
  }
  const blank = (api) => snapshot(api.createFromBuffer(data), 0, 0);
  assert.deepEqual((await blank(installed)).body, data);
  assert.equal((await blank(vpm)).body.length, 0);
  const short = (api) =>
    new Promise((resolve) =>
      api
        .createFromBuffer(Buffer.from("abcd"))
        .read(Buffer.alloc(6), 0, 6, 2, (_, n) => resolve(n)),
    );
  assert.equal(await short(installed), 4);
  assert.equal(await short(vpm), 2);
  await checkArchives({
    installed: { slicer: installed },
    vpm: { slicer: vpm },
    both: { slicer: vpm, crc: require("../../../packages/vbuffer-crc32") },
  });
}
check().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
