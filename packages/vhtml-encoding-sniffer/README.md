# vhtml-encoding-sniffer

Chooses the encoding jsdom uses before parsing an HTML byte stream.
The reference version is html-encoding-sniffer 7.0.0. VentiMath’s jsdom
fixture still uses 6.0.0.

```js
const sniff = require("vhtml-encoding-sniffer")
sniff(Buffer.from('<meta charset="utf-8">')) // "UTF-8"
```

The input is a Uint8Array or Buffer. A byte-order mark takes precedence over
`transportLayerEncodingLabel`. The [HTML prescan](https://html.spec.whatwg.org/multipage/parsing.html#prescan-a-byte-stream-to-determine-its-encoding)
examines at most 1,024 bytes from the start of the view. The scanner skips
comments and quoted attribute values on unrelated tags. It applies the first
occurrence of each attribute, checks legacy content-type pragmas and looks up
labels through [vexodus-bytes](../vexodus-bytes). The final fallback is
`defaultEncoding`, which defaults to windows-1252.

## Version differences

Like 7.0.0, this package detects UTF-16 XML signatures, recognizes an initial
XML encoding declaration when no HTML declaration wins and requires a complete
meta tag inside the scan window. The 6.0.0 control misses the XML cases and
can accept a quoted charset even when the closing angle bracket is absent.
This package only chooses an encoding. The caller performs byte decoding.

[Caller checks](../../scripts/testing-library-conformance#html-encoding-detection) · [Node and Bun benchmarks](bench/results)
