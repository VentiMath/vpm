# vset-cookie-parser

Combined Set-Cookie header splitting for React Router. VentiMath uses react-router 7.5.2. Its response header merger calls splitCookiesString on a parent header before adding missing cookies to a child response.

The named splitCookiesString export returns individual header values, preserves Expires dates, passes arrays through and returns an empty list for absent headers. Cookie attributes and individual name/value pairs remain opaque.

```js
const {splitCookiesString} = require("vset-cookie-parser")
splitCookiesString("theme=dark; Path=/, locale=en; Path=/")
```

The scanner tests the next field boundary after each comma and keeps the original bytes of each value. The upstream callable parse API, parseString and cookie policy are outside this integration.

See the [set-cookie-parser 2.7.2 comparison](../../scripts/testing-library-conformance#set-cookie-parser), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
