# vis-number

Numeric input checks for glob range generation. VentiMath uses the Astryx CLI. Its jscodeshift dependency reaches to-regex-range through micromatch, braces and fill-range.

The CommonJS function and ESM default accept finite primitive numbers and nonblank strings whose numeric conversion is finite. The consuming range compiler is responsible for requiring integer endpoints.

```js
const numeric = require("vis-number")
numeric("003") // true
numeric(" ") // false
```

Values are type-checked before numeric conversion, so an object cannot trigger coercion. Inputs containing only whitespace fail. Decimal exponents and base prefixes follow JavaScript conversion.

See the [is-number 7.0.0 comparison](../../scripts/testing-library-conformance#is-number), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
