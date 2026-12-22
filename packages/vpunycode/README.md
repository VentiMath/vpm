# vpunycode

Unicode label encoding and decoding for tr46. The site test DOM uses whatwg-url. Its tr46 processor calls the npm punycode label codec before and after its own domain mapping and validation.

encode and decode operate on one label with no xn-- prefix. The module is implemented from RFC 3492. It leaves IDNA mapping, Unicode normalization, label limits and domain validation to tr46.

```js
const {encode,decode} = require("vpunycode")
encode("bücher") // bcher-kva
decode("bcher-kva") // bücher
```

Arithmetic checks reject truncated digits, oversized deltas and points outside Unicode. This scope excludes the email and whole-domain convenience API. Use the npm control via punycode/ to avoid timing a runtime built-in.

See the [punycode 2.3.1 comparison](../../scripts/testing-library-conformance#punycode), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
