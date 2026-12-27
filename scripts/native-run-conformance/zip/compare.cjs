"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { promisify } = require("node:util");
const { candidate } = require("../fixture.cjs");
const { checkArchives } = require("../archive.cjs");
const installed = require("../node_modules/yauzl"),
  current = require("yauzl"),
  vpm = candidate("vyauzl");

async function snapshot(api, input, payloads) {
  const fromFile = typeof input === "string";
  const zip = await promisify(fromFile ? api.open : api.fromBuffer)(input, {
    lazyEntries: true,
  });
  return new Promise((resolve, reject) => {
    const entries = [];
    zip.once("error", reject);
    zip.on("entry", async (e) => {
      try {
        const row = [
          e.fileName,
          e.fileComment,
          e.compressionMethod,
          e.compressedSize,
          e.uncompressedSize,
          e.relativeOffsetOfLocalHeader,
          e.crc32,
          e.isEncrypted(),
          e.isCompressed(),
        ];
        if (payloads) {
          const stream = await promisify(zip.openReadStream.bind(zip))(e),
            chunks = [];
          await new Promise((finish, fail) =>
            stream
              .on("data", (c) => chunks.push(c))
              .once("end", finish)
              .once("error", fail),
          );
          row.push(Buffer.concat(chunks));
        }
        entries.push(row);
        zip.readEntry();
      } catch (err) {
        zip.close();
        reject(err);
      }
    });
    zip.once("end", () =>
      resolve({ entries, comment: zip.comment, count: zip.entryCount }),
    );
    zip.readEntry();
  });
}
async function check() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-zip-"));
  try {
    execFileSync("python3", [path.join(__dirname, "samples.py"), dir]);
    let records = 0,
      streams = 0;
    for (const file of ["regular", "descriptor", "long", "many", "wide"]) {
      const disk = path.join(dir, file + ".zip"),
        memory = fs.readFileSync(disk);
      const bodies = file !== "many";
      for (const input of [memory, disk]) {
        const expected = await snapshot(current, input, bodies);
        const legacy = await snapshot(installed, input, bodies);
        assert.deepEqual(legacy, expected, file + " baselines");
        const result = await snapshot(vpm, input, bodies);
        assert.deepEqual(result, expected, file + " VPM");
        assert.equal(result.count, result.entries.length);
        records += result.count;
        if (bodies) streams += result.count;
      }
    }
    console.log(
      records,
      "directory records and",
      streams,
      "payloads matched both baselines in memory and on disk",
    );
    const changed = fs.readFileSync(path.join(dir, "regular.zip"));
    const central = changed.indexOf(Buffer.from("504b0102", "hex"));
    changed[central + 16] ^= 1;
    for (const api of [installed, current])
      assert.equal((await snapshot(api, changed, true)).count, 12);
    await assert.rejects(snapshot(vpm, changed, true), /CRC32/);
    await checkArchives({
      installed: { zip: installed },
      current: { zip: current },
      vpm: { zip: vpm },
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const timeout = setTimeout(() => {
  console.error("ZIP checks timed out");
  process.exitCode = 1;
}, 60000);
check()
  .catch((e) => {
    console.error(e.stack);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(timeout));
