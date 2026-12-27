# vionic-utils-stream

A byte buffer for the subprocess output captured by Capacitor 8.2.0
and @ionic/utils-subprocess 3.0.1. The comparison target is
@ionic/utils-stream 3.1.7. The package uses the runtime's Writable
stream and has no package dependencies.

```js
import { WritableStreamBuffer } from "vionic-utils-stream";
import { pipeline } from "node:stream/promises";

const output = new WritableStreamBuffer();
await pipeline(child.stdout, output);
const text = output.consume().toString("utf8");
```

`size` counts unread bytes. `consume(n)` removes the first n bytes.
Omitting n drains the buffer. Capture bytes before decoding so that a
character split between writes survives intact. The buffer owns the
written data and subsequent writes leave previous results unchanged.

A read larger than `size` throws a RangeError before changing the buffer.
The reference implementation can return extra bytes and leave a negative
size. Negative, fractional and non-finite counts are also rejected.

Capacity grows geometrically. Partial reads advance a cursor without
moving the remaining bytes. `allocSize` and `growSize` are allocation
hints. The size of retained output has no application-level cap. Route
large, unbounded logs to a streaming destination.

The supported API is the byte-oriented `WritableStreamBuffer`. Ionic's
readable buffer, null sink, raw allocation helper and object-mode streams
are outside the Capacitor use case.

[Caller checks](../../scripts/native-run-conformance#process-output-capture) · [Measurements](bench/results)
