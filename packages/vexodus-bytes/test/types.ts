import bytes = require("vexodus-bytes/encoding.js");
const view = new DataView(new ArrayBuffer(4));
const bom: string | null = bytes.getBOMEncoding(view);
const decoder = new bytes.TextDecoder("utf-16", { fatal: true });
const text: string = decoder.decode(view, { stream: true });
const value = bytes.legacyHookDecode(view.buffer, "latin1");
// @ts-expect-error a number is not a byte source
bytes.getBOMEncoding(123);
