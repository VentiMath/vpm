# vxml-name-validator

Test XML names and namespace-qualified names with the two predicates used by
jsdom 27.4.0. Both return a boolean.

```js
import { name, qname } from "vxml-name-validator";

name("data-direction"); // true
name("a:b:c"); // true
qname("a:b:c"); // false
qname("svg:path"); // true
```

The [XML Name grammar](https://www.w3.org/TR/xml/#NT-Name) permits colons as
ordinary characters. A [QName](https://www.w3.org/TR/xml-names/#NT-QName)
allows one optional prefix, with a valid start character on each side of the
separator. The caller handles namespace bindings.

An ASCII lookup table covers common DOM tags and attributes. A single scan
checks Unicode code points up to U+EFFFF and rejects isolated surrogate
halves. No input strings are retained. JavaScript follows the string conversion
of xml-name-validator 5.0.0. The declarations accept strings.

Use [vxml-naming](../vxml-naming) for diagnostics or repair. See the
[jsdom checks](../../scripts/testing-library-conformance#xml-names)
and [measurements](bench/results).

In the isolated comparisons, qualified names took about half as long on
both runtimes. Plain DOM names took 31% less time on Node. The plain-name
result on Bun and the cost of creating an SVG group in jsdom on both
runtimes stayed within the measurement noise.
