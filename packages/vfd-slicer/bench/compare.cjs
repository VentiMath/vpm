"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const upstream = "fd-slicer",
  vpm = "vfd-slicer";
const control = require(path.resolve(root, dir, "node_modules/fd-slicer"));
const fixture = Buffer.alloc(132000, Buffer.from("0123456789abcdef"));
let fd, folder;
function source(api, file) {
  if (!file) return api.createFromBuffer(fixture, { maxChunkSize: 65536 });
  if (fd === undefined) {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-fd-"));
    const fileName = path.join(folder, "fixture");
    fs.writeFileSync(fileName, fixture);
    fd = fs.openSync(fileName, "r");
  }
  return api.createFromFd(fd);
}
function measure(name, file, stream) {
  const size = stream ? 131072 : 46,
    start = 247;
  return {
    name,
    async: true,
    make(side) {
      const src = source(side === upstream ? control : require(root), file);
      if (!stream)
        return () =>
          new Promise((resolve, reject) => {
            const buf = Buffer.allocUnsafe(size);
            src.read(buf, 0, size, start, (err, n) =>
              err ? reject(err) : resolve(n === size ? buf : null),
            );
          });
      return () =>
        new Promise((resolve, reject) => {
          const parts = [];
          src
            .createReadStream({
              start,
              end: start + size,
              highWaterMark: 65536,
            })
            .on("data", (c) => parts.push(c))
            .once("end", () => resolve(Buffer.concat(parts)))
            .once("error", reject);
        });
    },
    validate(out) {
      assert.deepEqual(out, fixture.subarray(start, start + size));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("Memory header, 46 bytes", false, false),
      measure("File header, 46 bytes", true, false),
      measure("File range, 128 KiB", true, true),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      dir + "package-lock.json",
      "../vpend/index.cjs",
    ],
    cleanup() {
      if (fd !== undefined) {
        fs.closeSync(fd);
        fs.rmSync(folder, { recursive: true, force: true });
      }
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
