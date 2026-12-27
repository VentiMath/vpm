import api, {
  type CapturedBytes,
  type WritableStreamBufferOptions,
} from "vionic-utils-stream";
const opts: WritableStreamBufferOptions = { highWaterMark: 32 };
const sink = new api.WritableStreamBuffer(opts);
const chunk: CapturedBytes = sink.consume(sink.size);
chunk.toString("utf8", 0, 1);
