import api, { BufferSlicer } from "vfd-slicer";
const source: BufferSlicer = api.createFromBuffer(new Uint8Array(8));
for await (const str of source.createReadStream({ encoding: "utf8" }))
  str.trim();
