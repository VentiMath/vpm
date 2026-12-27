# vxmlbuilder

Construct XML for Apple property lists and Capacitor plugin settings. The
same writer serves plist 3.1.0 and 6.0.2 with xmlbuilder 15.1.1 and the
xml2js 0.6.2 builder with xmlbuilder 11.0.1.

```js
import { create } from "vxmlbuilder";

const doc = create("feature", { headless: true });
doc.att("name", "Camera").ele("param", { name: "class", value: "A&B" });
doc.end({ pretty: true });
```

Use `ele` to descend and `up` to return to the parent. Call `end` from
any element for the entire document. The writer uses an explicit stack
and checks XML 1.0 names and characters with [vxmlchars](../vxmlchars).
It escapes attribute values and text separately. Use `txt` for text.
Reserve `raw` for trusted XML fragments such as prebuilt CDATA and base64
payloads. It checks characters but leaves markup intact.

The caller surface includes declarations, external doctype identifiers,
headless fragments, pretty formatting, explicit empty tags and a
`stringWriter` delegation hook for plist's empty data element. The hook
can change `allowEmpty` and return `this._element(node, options, level)`.
A custom serializer, internal DTD declarations, streaming callbacks,
object-to-XML conversion and arbitrary DOM editing are outside this scope.
The xml2js caller does its own object traversal.

[Caller checks](../../scripts/plist-conformance#xml-writer) cover both
dependency versions. [Benchmarks](bench/results) measure the pinned plist
builder with xmlbuilder 15.1.1 and vxmlbuilder.
