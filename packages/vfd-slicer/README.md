# vfd-slicer

Read ranges from a shared file descriptor or byte view. This package
implements the fd-slicer 1.1.0 read operations used by yauzl 2.10.0
during APK and IPA inspection. File reads run one at a time through
[vpend](../vpend).

```js
import { createFromFd } from "vfd-slicer";

const file = createFromFd(fd, { autoClose: true });
const header = file.createReadStream({ start: 0, end: 46 });
for await (const chunk of header) consume(chunk);
```

- `read(target, offset, length, position, callback)` reports the actual
  number of bytes copied, including short reads and zero at EOF. With
  two bytes left, fd-slicer can report four for a six-byte buffer read.
- `createReadStream` uses inclusive start and exclusive end byte offsets.
  The range [0, 0) is empty. The upstream buffer reader returns the
  entire backing buffer for that range. Memory streams share their
  input view and honor `maxChunkSize`.
- Each stream retains a reference until completion or destruction.
  Use `ref()` and `unref()` to keep an archive open between streams.
  With `autoClose`, the final release waits for outstanding file reads.
  The caller owns the descriptor by default.
- Cancellation follows the native Readable lifecycle. Calling
  `destroy()` alone closes the stream without inventing an error.

This is a read-only package. File writes and write streams are outside
the application scope.

[Caller checks](../../scripts/native-run-conformance#range-reads) · [Measurements](bench/results)
