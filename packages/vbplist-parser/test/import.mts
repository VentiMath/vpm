import plist, { parseBuffer, type Limits } from "vbplist-parser";
const options: Limits = { maxObjectSize: plist.maxObjectSize };
parseBuffer(new Uint8Array(50), options);
