import write = require("vwrite-file-atomic");
const result: Promise<void> = write("source.ts", "new content", (err) => {
  if (err) throw err;
});
const opts: write.Options = {
  chown: false,
  fsync: false,
  tmpfileCreated: (p) => p.trim(),
};
write.sync("test", new Uint8Array(1), opts);
// @ts-expect-error ownership requires both uid and gid
write("test", "data", { chown: { uid: 3 } });
