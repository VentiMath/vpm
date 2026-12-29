import write, { sync, type Options } from "vwrite-file-atomic";
const options: Options = { mode: 0o600 };
await write("test", "value", options);
sync("path", new DataView(new ArrayBuffer(4)));
