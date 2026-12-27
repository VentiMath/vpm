# vxmldom

A read-only XML tree for Apple property lists. The target is the DOMParser
surface used by plist 3.1.0 with @xmldom/xmldom 0.8.11 and plist 6.0.2
with 0.9.12. It builds on [vsaxes](../vsaxes).

```js
import { DOMParser } from "vxmldom";

const doc = new DOMParser().parseFromString(
  '<plist version="1.0"><string>A &amp; B</string></plist>',
  'text/xml'
);
doc.documentElement.firstChild.textContent; // "A & B"
```

The older caller omits the media type. The newer one supplies a
`normalizeLineEndings` callback to preserve Unicode separators according to
XML 1.0. The parser exposes ordered children, node names, values and types,
sibling and parent links, tag lookup, attributes and text content. Comments,
processing instructions and CDATA remain separate nodes. Tree traversal
does not consume a JavaScript call frame for every element.

Malformed XML throws before the caller can process a partial document.
For example, the 0.8.11 path accepts trailing text and decodes an invalid
zero reference. External identifiers are metadata only. The reader does
not load resources or interpret internal DTD subsets. HTML parsing, DOM
mutation, serialization, error recovery and precise source locations are
outside this package's scope.

[Caller checks](../../scripts/plist-conformance#xml-reader) and
[paired benchmarks](bench/results) exercise the actual plist parser.
