# vto-regex-range

Decimal range patterns for fill-range and brace globs. Astryx uses jscodeshift. Its micromatch dependency reaches to-regex-range via braces and fill-range, including unwrapped patterns for larger glob expressions.

The callable accepts signed safe integers or decimal strings, including padded and reversed endpoints. It supports wrap, capture, shorthand, relaxZeros, strictZeros and clearCache. Comparison covers the set of strings matched by a pattern. Equivalent expressions may differ in spelling or alternative order.

```js
const range = require("vto-regex-range")
const source = range("003", "024", { strictZeros: true })
new RegExp("^" + source + "$").test("012") // true
```

Ranges are partitioned by digit count, common prefix and boundary digits. Work scales with endpoint length. A FIFO cache holds at most 256 short requests. Nondecimal, fractional and unsafe endpoints are rejected. No writable upstream cache object is exposed.

See the [to-regex-range 5.0.1 comparison](../../scripts/testing-library-conformance#to-regex-range), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
