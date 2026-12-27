"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { inflateRawSync } = require("node:zlib");
const { promisify } = require("node:util");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const zip = require("vyauzl"),
  build = require("./zip.fixture.cjs");
const rows = [
  { name: "dir/" },
  { name: "dir/file.txt", data: "example" },
  { name: "dir/彩", data: "hello world", compress: true },
];
const contents = async (stream) => {
  const chunks = [];
  for await (const c of stream) chunks.push(c);
  return Buffer.concat(chunks);
};
const disk = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vyauzl-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "sample.zip");
  fs.writeFileSync(file, build(rows));
  return file;
};
test("callable entry delivery is lazy and compatible with promisify", async () => {
  const esm = await import("vyauzl");
  assert.equal(esm.default, zip);
  const z = await promisify(zip.fromBuffer)(build(rows, "demo"), {
    lazyEntries: true,
  });
  assert.equal(z.comment, "demo");
  assert.equal(z.entriesRead, 0);
  for (const row of rows) {
    const next = once(z, "entry");
    z.readEntry();
    const [entry] = await next;
    assert.ok(entry instanceof zip.Entry);
    assert.equal(entry.fileName, row.name);
    const s = await promisify(z.openReadStream.bind(z))(entry);
    assert.equal((await contents(s)).toString(), row.data ?? "");
  }
  const end = once(z, "end");
  z.readEntry();
  await end;
  z.close();
  z.close();
});
test("eager entries, empty archives and comments containing signature bytes", async () => {
  for (const files of [[], rows]) {
    const found = [];
    await new Promise((resolve, reject) =>
      zip.fromBuffer(
        build(files, "note PK\x05\x06" + "x".repeat(40)),
        (error, z) => {
          if (error) return reject(error);
          z.on("entry", (e) => found.push(e.fileName))
            .once("end", resolve)
            .once("error", reject);
        },
      ),
    );
    assert.deepEqual(
      found,
      files.map((f) => f.name),
    );
  }
});
test("closing the archive keeps accepted streams alive until they finish", async (t) => {
  const z = await zip.openPromise(disk(t));
  const reads = [];
  const closed = once(z, "close");
  for await (const entry of z.eachEntry()) {
    if (entry.fileName === "dir/") continue;
    reads.push(z.openReadStreamPromise(entry));
  }
  assert.equal(z.isOpen, false);
  const streams = await Promise.all(reads);
  assert.deepEqual(
    await Promise.all(streams.map(async (s) => (await contents(s)).toString())),
    ["example", "hello world"],
  );
  await closed;
});
test("stopping iteration early closes owned files and cancelling a range frees its reference", async (t) => {
  const z = await zip.openPromise(disk(t));
  const closed = once(z, "close");
  for await (const entry of z.eachEntry()) {
    const stream = await z.openReadStreamPromise(entry);
    stream.destroy();
    break;
  }
  await closed;
  assert.equal(z.entriesRead, 1);
});
test("caller-owned file descriptors remain available until explicit close", async (t) => {
  const fd = fs.openSync(disk(t), "r");
  const z = await zip.fromFdPromise(fd);
  for await (const entry of z.eachEntry()) assert.ok(entry.canDecodeFileData());
  assert.equal(z.isOpen, true);
  assert.ok(fs.fstatSync(fd).size);
  const closed = once(z, "close");
  z.close();
  await closed;
});
test("exclusive ranges, compressed bytes and entry ownership", async () => {
  const z = await zip.fromBufferPromise(build(rows)),
    other = await zip.fromBufferPromise(build([]));
  const [empty, stored, compressed] = await Array.fromAsync(z.eachEntry());
  assert.equal(
    (await contents(await z.openReadStreamPromise(empty))).length,
    0,
  );
  assert.equal(
    (
      await contents(
        await z.openReadStreamPromise(stored, { start: 1, end: 4 }),
      )
    ).toString(),
    "xam",
  );
  assert.equal(
    (await contents(await z.openReadStreamPromise(stored, { end: 0 }))).length,
    0,
  );
  const raw = await contents(
    await z.openReadStreamPromise(compressed, { decodeFileData: false }),
  );
  assert.equal(inflateRawSync(raw).toString(), "hello world");
  await assert.rejects(z.openReadStreamPromise(compressed, { end: 1 }), /raw/);
  await assert.rejects(other.openReadStreamPromise(stored), /Unknown/);
  await assert.rejects(
    z.openReadStreamPromise(stored, { start: 2, end: 1 }),
    RangeError,
  );
  z.close();
  await assert.rejects(z.openReadStreamPromise(empty), /closed/);
});
test("a corrupt stored or compressed payload fails verification before successful end", async () => {
  for (const file of [
    { data: "abc", crc: 7 },
    { data: "abc", compress: true, crc: 7 },
    { data: "abc", compress: true, size: 2 },
    { data: "abc", compress: true, size: 4 },
  ]) {
    const z = await zip.fromBufferPromise(build([{ name: "x", ...file }]));
    for await (const entry of z.eachEntry()) {
      await assert.rejects(
        async () => contents(await z.openReadStreamPromise(entry)),
        /CRC32|size|Truncated/,
      );
    }
  }
});
test("path policy, raw names, CP437 and strict separators", async () => {
  const read = async (name, options) => {
    const z = await zip.fromBufferPromise(build([{ name, flags: 0 }]), options);
    return (await Array.fromAsync(z.eachEntry()))[0].fileName;
  };
  assert.equal(await read(Buffer.of(0x82, 0x2e, 65)), "é.A");
  assert.equal(await read("a\\b"), "a/b");
  assert.deepEqual(
    await read("a\\b", { decodeStrings: false }),
    Buffer.from("a\\b"),
  );
  await assert.rejects(read("a\\b", { strictFileNames: true }), /Backslash/);
  for (const n of ["../x", "a\\..\\file", "/root", "Z:/x", "a\0b"])
    await assert.rejects(read(n), /filename/);
});
test("invalid directory bounds, truncated records and local headers are rejected", async () => {
  const buf = build(rows);
  await assert.rejects(
    zip.fromBufferPromise(buf.subarray(0, -1)),
    /end record/,
  );
  const bad = Buffer.from(buf);
  bad.writeUInt32LE(0xffffffef, bad.length - 6);
  await assert.rejects(zip.fromBufferPromise(bad), /directory/);
  const invalid = Buffer.from(buf);
  invalid[0] = 0;
  const reader = await zip.fromBufferPromise(invalid);
  const [entry] = await Array.fromAsync(reader.eachEntry());
  await assert.rejects(reader.openReadStreamPromise(entry), /local header/);
  assert.throws(
    () => zip.parseExtraFields(Buffer.of(1, 0, 8, 0)),
    /Incomplete/,
  );
});

test("DEFLATE checks every byte across read windows and the final short chunk", async () => {
  const data = Buffer.alloc(2 * 65536 + 17, "mobile-data");
  const files = [
    { name: "app/asset", data, compress: true },
    { name: "app/bad-crc", data, compress: true, crc: 0 },
    { name: "app/bad-size", data, compress: true, size: data.length - 1 },
  ];
  const archive = await zip.fromBufferPromise(build(files));
  for await (const entry of archive.eachEntry()) {
    const stream = await archive.openReadStreamPromise(entry);
    if (entry.fileName === "app/asset") {
      assert.deepEqual(await contents(stream), data);
    } else {
      await assert.rejects(
        contents(stream),
        entry.fileName === "app/bad-crc" ? /CRC32/ : /size/,
      );
    }
  }
});
