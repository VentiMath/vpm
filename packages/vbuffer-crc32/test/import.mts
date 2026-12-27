import crc32, { signed, unsigned } from "vbuffer-crc32";
const hex: string = crc32(new DataView(new ArrayBuffer(8))).toString("hex");
unsigned("filename", signed("root/"));
