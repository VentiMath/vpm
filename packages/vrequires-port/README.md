# vrequires-port

Default port decisions for URL parsing. VentiMath loads MSW for retained demo pages. Its bundled tough-cookie dependency uses url-parse to read request URLs.

The callable accepts numeric or string ports and the lowercase scheme strings produced by url-parse. It distinguishes HTTP, HTTPS, WebSocket, FTP, Gopher, file and unknown schemes. It does not validate complete URLs.

```js
const required = require("vrequires-port")
required(443, "https:") // false
```

A fixed scheme table ignores inherited property names. Protocol casing stays with the caller, matching requires-port 1.0.0.

See the [requires-port 1.0.0 comparison](../../scripts/testing-library-conformance#requires-port), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
