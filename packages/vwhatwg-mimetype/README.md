# vwhatwg-mimetype

Parse a Content-Type value for HTML and XML documents or a data URL.
The CommonJS constructor used by jsdom also exposes the named
`MIMEType` export used by data-urls. ESM supports both forms.

```js
import { MIMEType } from "vwhatwg-mimetype";

const mime = new MIMEType('Image/SVG+XML; Charset="UTF-8"');
mime.isXML(); // true
mime.parameters.get("charset"); // "UTF-8"
mime.toString(); // "image/svg+xml;charset=UTF-8"
```

The constructor throws on invalid types. `MIMEType.parse(input)` returns
`null` instead. Parameter names ignore ASCII case and the first valid
occurrence wins. Plain types allocate parameter storage on first access.
Use `isHTML()`, `isXML()` or `isJavaScript({ prohibitParameters: true })`
to classify a parsed value.

The target is the MIME type API of whatwg-mimetype 4.0.0 and 5.0.0.
The 5.x byte-sniffing API is outside this package's scope. Empty parameter
names are rejected, and chained `set` calls and `forEach` callbacks keep
the validating parameter view instead of exposing its backing map.

See [caller checks](../../scripts/testing-library-conformance#mime-types)
and [Node and Bun measurements](bench/results).
