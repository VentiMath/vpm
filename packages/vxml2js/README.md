# vxml2js

Convert mobile configuration XML to JavaScript objects and back. The
comparison target is xml2js 0.6.2. The runtime uses [vsax](../vsax)
for strict XML and [vxmlbuilder](../vxmlbuilder) for output.

```js
import { Builder, parseStringPromise } from "vxml2js";

const { feature } = await parseStringPromise(
  '<feature name="Camera"><param>photo</param></feature>'
);
const output = new Builder({ headless: true, rootName: "feature" })
  .buildObject(feature);
```

Capacitor reads Android manifests, Apple property lists and plugin XML.
The default shape uses `$` for attributes, `_` for text and arrays for
named children. With `explicitChildren`, the children appear under
`$$`. Add `preserveChildrenOrder` to retain an ordered list with
`#name` on each entry alongside grouped lookups. Use the default
grouped representation for the builder.

`parseString` defaults to synchronous callbacks. `parseStringPromise`
and `Parser` support separate reads, including asynchronous chunking.
A result is delivered only after the entire input passes validation.
The pinned callback may return the first root despite trailing text
or a second root. Grouping uses own keys so an element named
`constructor` cannot pick up a value from the object prototype.

The builder supports explicit root names, headless fragments, attributes,
repeated children, escaping, CDATA and pretty output. It traverses objects
iteratively and rejects cycles. Loose parsing, validator and processor
pipelines, automatic namespace generation and serializing ordered metadata
are outside this application scope. XML line endings follow vsax.

[Caller checks](../../scripts/sax-conformance#capacitor-xml) · [Measurements](bench/results)
