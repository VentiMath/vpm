"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("../fixture.cjs");
const { checkArchives } = require("../archive.cjs");
const installed = require("../node_modules/buffer-crc32"),
  current = require("buffer-crc32"),
  crc = candidate("vbuffer-crc32");
async function main() {
  let count = 0;
  const messages = [
    "",
    "AndroidManifest.xml",
    "Payload/練習📱.app/résumé.txt",
    "Δοκιμή",
    "\0a\0",
    "123456789",
  ];
  for (let n = 0; n < 128; n++) {
    const bytes = Buffer.alloc(n * 3);
    for (let j = 0; j < bytes.length; j++) bytes[j] = (n + 123 * j) & 255;
    messages.push(bytes);
  }
  for (const value of messages) {
    for (const previous of [
      undefined,
      -1,
      0,
      0x81234567,
      Buffer.from("12345678", "hex"),
    ]) {
      for (const lib of [installed, current]) {
        assert.deepEqual(crc(value, previous), lib(value, previous));
        assert.equal(
          crc.unsigned(value, previous),
          lib.unsigned(value, previous),
        );
        assert.equal(crc.signed(value, previous), lib.signed(value, previous));
        count += 3;
      }
    }
    const bytes = Buffer.from(value);
    for (let i = 0; i <= bytes.length; i++) {
      assert.equal(
        crc.unsigned(bytes.subarray(i), crc(bytes.subarray(0, i))),
        installed.unsigned(bytes),
      );
    }
  }
  console.log(
    count,
    "CRC comparisons matched both controls and all byte cuts reassembled",
  );
  await checkArchives({
    installed: { crc: installed },
    current: { crc: current },
    vpm: { crc },
  });
}
main().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
