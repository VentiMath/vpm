"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { finished } = require("node:stream/promises");
const { mobile, rebind } = require("./fixture.cjs");

async function checkArchives(configurations) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-mobile-"));
  try {
    execFileSync("python3", [path.join(__dirname, "archive.py"), root]);
    for (const [label, options] of Object.entries(configurations)) {
      const bindings = {};
      const crcInputs = [];
      if (options.crc)
        bindings["buffer-crc32"] = {
          unsigned(bytes) {
            crcInputs.push(bytes.toString());
            return options.crc.unsigned(bytes);
          },
        };
      if (options.pend)
        bindings["fd-slicer"] = rebind(require.resolve("fd-slicer"), {
          pend: options.pend,
        });
      if (options.slicer) bindings["fd-slicer"] = options.slicer;
      const yauzl = options.zip ?? rebind(require.resolve("yauzl"), bindings);
      const unzip = mobile("utils/unzip", { yauzl });
      const apk = mobile("android/utils/apk", { "../../utils/unzip": unzip });
      const writes = [];
      const ipa = mobile("ios/utils/app", {
        ...(options.io ? { "@ionic/utils-fs": options.io } : {}),
        "../../utils/unzip": unzip,
        fs: {
          createWriteStream(file) {
            const out = fs.createWriteStream(file);
            writes.push(finished(out));
            return out;
          },
        },
      });
      for (const variant of [0, 1]) {
        const dest = path.join(root, label + variant);
        const info = await apk.getApkInfo(path.join(root, variant + ".apk"));
        assert.deepEqual(info, {
          appId: "org.example.demo",
          activityName: ".Demo",
        });
        const dir = await ipa.unzipIPA(path.join(root, variant + ".ipa"), dest);
        await Promise.all(writes);
        assert.equal(dir, "Payload/練習📱.app/");
        const read = (name) => fs.readFileSync(path.join(dest, name));
        assert.equal(read(dir + "résumé.txt").toString(), "demo");
        assert.equal(read("Payload/Demo.app/fallback.txt").toString(), "old");
        assert.ok(!fs.existsSync(path.join(dest, dir, "ignored.txt")));
        assert.deepEqual(
          read(dir + "data.bin"),
          Buffer.alloc(
            131072,
            Buffer.from(Array.from({ length: 256 }, (_, i) => i)),
          ),
        );
      }
      if (options.crc) {
        const names = [
          "old.xml",
          "manifest.bin",
          "Payload/Demo.app/",
          "Payload/Demo.app/notes.txt",
          "Payload/Demo.app/fallback.txt",
          "Payload/Demo.app/extra.bin",
        ];
        assert.deepEqual(crcInputs, [...names, ...names]);
      }
    }
    console.log(
      Object.keys(configurations).length,
      "configurations passed stored and deflated APK and IPA checks",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
module.exports = { checkArchives };
