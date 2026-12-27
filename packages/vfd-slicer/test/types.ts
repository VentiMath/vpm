import { createFromBuffer, createFromFd } from "vfd-slicer";
const file = createFromFd(5, { autoClose: true });
file.read(new Uint8Array(6), 0, 6, 12, (error, n, bytes) => {
  if (!error) bytes.slice(0, n);
});
createFromBuffer(new Uint8Array(4))
  .createReadStream({ end: 3 })
  .on("data", (bytes) => bytes.subarray(1));
// @ts-expect-error invalid byte position
file.createReadStream({ start: "0" });
