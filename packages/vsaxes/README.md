# vsaxes

An independent XML event parser for jsdom's SVG, document and fragment paths. It uses [vxmlchars](../vxmlchars) for XML name and character checks.

```js
const { SaxesParser } = require("vsaxes")
const parser = new SaxesParser({ xmlns: true })
parser.on("opentag", ({ uri, local }) => console.log(uri, local))
parser.write('<svg xmlns="http://www.w3.org/2000/svg"/>').close()
```

The parser tracks namespace scope on an explicit element stack. It waits for complete markup and text runs across writes, so memory use includes the longest unfinished token. It supports namespace-aware and plain attributes, XML declarations, comments, processing instructions, CDATA, numeric references and the five predefined entities. The doctype event lets jsdom install literal entries in `ENTITIES`. Closing a valid document resets this state.

The comparison target is saxes 6.0.0. Parsing stops on the first error. Locations identify the token, and recovery, exact diagnostics, full DTD validation, external resources and recursive entity expansion are outside scope. See the [caller checks](../../scripts/testing-library-conformance#xml-events) and [benchmarks](bench/results).
