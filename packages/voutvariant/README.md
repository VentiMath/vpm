# voutvariant

Assertion and message formatting for MSW. MSW and its interceptors use invariant for handler setup and request checks. Their diagnostics format strings with positional arguments.

Exports format, InvariantError, invariant and invariant.as. Handles string, numeric and JSON interpolation, printable objects, escaped percent signs and unused arguments. Comparisons cover the message patterns in MSW and its logger.

```js
const { invariant } = require("voutvariant")
invariant(Array.isArray([]), "Expected %s", "handlers")
```

Successful assertions skip formatting entirely. Stack trimming and exotic object formatting are outside scope. JSON conversion errors propagate.

See the [outvariant 1.4.3 comparison](../../scripts/testing-library-conformance#outvariant), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
