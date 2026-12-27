import { WritableStreamBuffer } from "vionic-utils-stream";
const out = new WritableStreamBuffer({ allocSize: 4, growSize: 128 });
out.on("finish", () => out.consume().toString("utf8"));
const ok: boolean = out.write(new Uint8Array(5));
out.end("done", "utf8");
const data: Uint8Array = out.consume(1);
// @ts-expect-error capture is byte oriented
out.write({ data: 42 });
// @ts-expect-error consume requires a byte count
out.consume("3");
