import crc32 = require("vbuffer-crc32");
const first: crc32.Checksum = crc32("Payload/");
const checksum: number = crc32.unsigned(new Uint8Array(8), first);
crc32("App", checksum).readUInt32BE();
// @ts-expect-error seeds are checksums
crc32("data", "bad");
