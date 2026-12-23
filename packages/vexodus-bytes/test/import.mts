import { TextEncoder, TextDecoder } from "vexodus-bytes/encoding.js";
import { getBOMEncoding, labelToName } from "vexodus-bytes/encoding-lite.js";
import { legacyHookDecode } from "vexodus-bytes";
const dst = new Uint8Array(10);
const result: number = new TextEncoder().encodeInto("abc", dst).written;
const value: string = new TextDecoder().decode(dst);
const raw: string = legacyHookDecode(dst, labelToName("utf8") ?? "utf-8");
const bom: "utf-8" | "utf-16le" | "utf-16be" | null = getBOMEncoding(dst);
