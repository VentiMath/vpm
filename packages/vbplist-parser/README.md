# vbplist-parser

Decode binary Apple property lists in native-run 2.0.3. Capacitor uses
these readers for iOS device messages and binary pairing records. The
package has no dependencies.

```js
import { parseBuffer } from "vbplist-parser";

const [record] = parseBuffer(bytes);
```

Pass a Buffer or Uint8Array containing one complete `bplist00` document.
The result is a one-element array. It can contain dictionaries, arrays,
strings, buffers, dates, booleans, null, UIDs, real numbers and integers.
The decoder respects the view's byte range and copies binary payloads.
File operations, XML, keyed archive reconstruction and process-wide
limit setters are outside this package's scope.

### Integer precision

The installed bplist-parser 0.3.2 reads an encoded 4,294,967,296 as zero.
Like 0.9.0, vbplist-parser returns numbers in the safe integer range and
native bigint values outside it. The iOS protocol readers also pass the
result array to JSON.stringify for logging. Plain bigint values cause
that step to throw. When the result contains a bigint, the returned array
has a non-enumerable toJSON method that formats those integers as decimal
strings. Reading the array retains exact values. If you extract the root
and serialize it separately, supply your own bigint replacer.

### Limits

The default ceilings are 100,000,000 bytes for input and separately for
expanded string and data payloads, 1,000,000 objects, 1,000,000 object
visits including repeated references, and 256 levels below the root.
A second argument may lower the first three limits for one call via
`maxObjectSize`, `maxObjectCount` and `maxExpandedObjectCount`. Invalid
offsets, truncated objects, cyclic references and unsupported tags fail
the read.

[Caller checks](../../scripts/native-run-conformance#ios-binary-property-lists) · [Measurements](bench/results)
