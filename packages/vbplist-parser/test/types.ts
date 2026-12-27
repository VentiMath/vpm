import { parseBuffer, type Value, UID } from "vbplist-parser";
const [decoded]: [Value] = parseBuffer(new Uint8Array(50), {
  maxObjectCount: 100,
});
const [device] = parseBuffer<{ name: string }>(new Uint8Array(44));
device.name.toUpperCase();
const n: number | bigint = new UID(5).UID;
// @ts-expect-error a filename is not a binary message
parseBuffer("device.plist");
