# velementtree

Read Android SDK package metadata using [vsax](../vsax). The application
target is the elementtree 0.1.7 API used by native-run 2.0.3.

```js
import { parse } from "velementtree";

const tree = parse(
  '<repository><localPackage path="platforms;android-35">' +
  '<display-name>Android 35</display-name></localPackage></repository>'
);
const path = tree.find("./localPackage")?.get("path");
const name = tree.findtext("./localPackage/display-name");
```

`parse` returns an ElementTree. `XML` returns its root element directly.
Both accept XML text or UTF-8 bytes. Relative child paths support
`.`, literal names, including prefixed names, and the `*` wildcard.
`find` returns the first complete match or null. `findall` preserves
document order. An existing empty node has empty text. Missing attributes
and `findtext` use the supplied fallback or undefined.

Text before the first child belongs to the element. Text following
a child goes into that child's `tail`. Names are looked up only in
declared attributes. A duplicate attribute causes an error, where
0.1.7 keeps the first value. An ElementTree accepts a new root only
after validating a complete replacement document.

This package covers SDK discovery. XML editing and output, custom
parsers, descendant queries, predicates and general XPath are outside
the supported surface.

[Caller checks](../../scripts/sax-conformance#android-sdk-metadata) · [Measurements](bench/results)
