# vtough-cookie

In-memory cookies for jsdom 27.4 documents, resource requests and
synchronous XHR snapshots. Uses [vtldts](../vtldts) for private and public
domain boundaries. The app pins tough-cookie 6.0.1. This package follows
6.1.1 in rejecting Secure writes from insecure origins by default, with
local HTTP support for the test server.

```js
const { CookieJar } = require("vtough-cookie")
const jar = new CookieJar(null, { looseMode: true })
const url = "https://club.example.org/notes"
jar.setCookieSync("draft=sample; Path=/; SameSite=Lax", url, { http: false })
jar.getCookieStringSync(url, { http: false }) // "draft=sample"
```

The synchronous API covers domain and path scope, expiration, ordering,
Secure and HttpOnly access, SameSite contexts, common name prefixes and
trusted in-memory snapshots. Replacing a cookie preserves its position
and starts a new Max-Age clock. The parser accepts ordinary HTTP dates
through the runtime date parser and rejects control characters and
domains starting with multiple dots.

This is a test-environment jar. Async stores, callback methods, persistence,
full legacy date recovery and browser cookie policy emulation are outside
scope. Only restore snapshots from trusted test data.

[Caller checks](../../scripts/testing-library-conformance#cookie-jars) · [Node and Bun benchmarks](bench/results)
