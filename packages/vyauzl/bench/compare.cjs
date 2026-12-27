"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const build = require("../test/zip.fixture.cjs");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/native-run-conformance/";
const upstream = "yauzl",
  vpm = "vyauzl";
const installed = require(path.resolve(root, dir, "node_modules/yauzl"));
const rows = Array.from({ length: 128 }, (_, i) => ({
  name: "res/images/demo-" + i + ".png",
  data: "asset",
}));
const catalogue = build(rows);
const manifest = Buffer.alloc(4096, "demo");
const apk = build([
  ...rows.slice(0, 8),
  { name: "AndroidManifest.xml", data: manifest, compress: true },
  ...rows,
]);
const ipa = build([
  {
    name: "Payload/Demo.app/assets.bin",
    data: Buffer.alloc(131072, "0123456789abcd"),
    compress: true,
  },
]);
let folder;
function measure(name, buffer, file, entry, expected) {
  return {
    name,
    async: true,
    make(side) {
      const api = side === upstream ? installed : require(root);
      let src = buffer;
      if (file) {
        folder ??= fs.mkdtempSync(path.join(os.tmpdir(), "vpm-mobile-zip-"));
        src = path.join(folder, "sample.apk");
        fs.writeFileSync(src, buffer);
      }
      return () =>
        new Promise((resolve, reject) => {
          const open = file ? api.open : api.fromBuffer;
          open(src, { lazyEntries: true }, (err, zip) => {
            if (err) return reject(err);
            let count = 0,
              answer;
            zip.once("error", reject);
            if (file) zip.once("close", () => resolve(answer));
            zip.once("end", () => {
              if (entry) reject(new Error("missing entry"));
              else resolve(count);
            });
            zip.on("entry", (info) => {
              count++;
              if (info.fileName !== entry) return zip.readEntry();
              zip.openReadStream(info, (err, stream) => {
                if (err) return reject(err);
                const chunks = [];
                stream
                  .on("data", (c) => chunks.push(c))
                  .once("error", reject)
                  .once("end", () => {
                    answer = Buffer.concat(chunks);
                    zip.close();
                    if (!file) resolve(answer);
                  });
              });
            });
            zip.readEntry();
          });
        });
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("128 entries in memory", catalogue, false, null, 128),
      measure(
        "APK manifest from disk",
        apk,
        true,
        "AndroidManifest.xml",
        manifest,
      ),
      measure(
        "128 KiB IPA item in memory",
        ipa,
        false,
        "Payload/Demo.app/assets.bin",
        Buffer.alloc(131072, "0123456789abcd"),
      ),
    ],
    files: [
      "index.cjs",
      "directory.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "test/zip.fixture.cjs",
      dir + "package-lock.json",
      "../vpend/index.cjs",
      "../vfd-slicer/index.cjs",
      "../vbuffer-crc32/index.cjs",
    ],
    cleanup() {
      if (folder) fs.rmSync(folder, { recursive: true, force: true });
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
