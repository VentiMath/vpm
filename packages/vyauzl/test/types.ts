import { open, fromBufferPromise, fromFd } from "vyauzl";
open("file.apk", { lazyEntries: true }, (error, archive) => {
  if (error || !archive) return;
  archive.on("entry", (entry) => {
    if (entry.fileName.endsWith(".xml"))
      archive.openReadStream(entry, (err, input) =>
        input?.on("data", (data) => data.byteLength),
      );
    else archive.readEntry();
  });
  archive.readEntry();
});
fromFd(1, (err, archive) => archive?.close());
fromBufferPromise(new Uint8Array(100), { decodeStrings: false }).then(
  (z) => z.comment.byteLength,
);
// @ts-expect-error descriptor is numeric
fromFd("file", () => {});
