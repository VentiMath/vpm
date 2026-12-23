# vdata-urls

Decode inline resources in jsdom 27.4. Both the string parser and
`fromURLRecord` return a `vwhatwg-mimetype` object and a `Uint8Array`
or return `null` for invalid URLs and invalid base64.

```js
const dataURL = require("vdata-urls")
const { mimeType, body } = dataURL("data:text/plain;charset=utf-8,%CF%80")
String(mimeType) // "text/plain;charset=utf-8"
new TextDecoder().decode(body) // "π"
```

The [Fetch data URL algorithm](https://fetch.spec.whatwg.org/#data-urls)
keeps the query as part of the payload, omits fragments and splits at a
literal comma before decoding. A plus sign stays a plus sign. Byte decoding
preserves invalid UTF-8. Base64 permits ASCII whitespace and unpadded input,
with alphabet and length checks before decoding.

Compared with data-urls 6.0.1 and 8.0.0. This server-side package uses
Node-compatible buffers and works on URL records from `vwhatwg-url`. Callers
remain responsible for limits on input size and any further interpretation
of the decoded content.

[Caller checks](../../scripts/testing-library-conformance#data-urls) · [Node and Bun benchmarks](bench/results)
