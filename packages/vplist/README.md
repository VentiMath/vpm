# vplist

Read and write Apple XML property lists for Capacitor iOS configuration
and native-run device messages. This implementation combines
[vxmldom](../vxmldom) and [vxmlbuilder](../vxmlbuilder). The comparison
targets are plist 6.0.2 and the installed 3.1.0.

```js
import { build, parse } from "vplist";

const xml = build({ Enabled: true, Names: ["Alpha", "Beta"] });
const settings = parse(xml);
```

Pass XML text or UTF-8 bytes to `parse`. Integers from −2⁶³ through 2⁶⁴−1
decode to numbers when safe and to bigint otherwise. Pass `bigint: false`
to accept rounding. Data fields return Node Buffers so the device reader
can call `toString()` on a nested XML payload. The newer control returns a
Uint8Array. A typed-array view encodes only its own bytes. Version 3.1.0
encodes its whole backing store and rounds large integers on read.

`build` takes dictionaries, arrays, strings, numbers, bigint, booleans,
dates and bytes. It skips null and undefined entries, writes timestamps
to whole seconds unless `dateMilliseconds` is set and emits an explicit
closing tag for empty data. Use `headless` to omit the declaration and
doctype, or `pretty: false` to skip indentation. Traversal is iterative.

The reader requires one root value and rejects malformed numbers, calendar
dates, base64 and incomplete dictionaries. Dictionary keys become own
properties. Binary plist files, OpenStep, custom operation hooks and XML
encodings other than UTF-8 are outside this scope. The mobile tooling
uses a separate binary parser.

[Caller checks](../../scripts/plist-conformance#apple-property-lists) · [Measurements](bench/results)
