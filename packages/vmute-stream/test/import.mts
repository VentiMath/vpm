import MuteStream from "vmute-stream";
const stream = new MuteStream();
const destination = {
  write(_chunk: string | Uint8Array) {
    return true;
  },
  on() {},
  columns: 60,
};
const output = stream.pipe(destination, { end: false });
const size: number = stream.columns ?? output.columns;
void size;
// @ts-expect-error strings and byte arrays only
stream.write(20);
