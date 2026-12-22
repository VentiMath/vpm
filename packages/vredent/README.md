# vredent

Normalize indentation in diagnostic text. Jest DOM uses this operation for
the expected and received parts of a mismatch.

```js
import redent from "vredent";
redent("    Score\n      42", 2); // "  Score\n    42"
redent("  x\r\n\r\n  y", 1, { indent: "> ", includeEmptyLines: true });
// "> x\r\n> \r\n> y"
```

The default count is zero. [vstrip-indent](../vstrip-indent) removes the
common margin before [vindent-string](../vindent-string) adds the requested
prefix. Relative indentation and outer line endings are preserved. The
CommonJS export is callable. The ES module exports the function as default.
Both declaration formats expose the same `Options` type.

## Compatibility

The comparison targets redent 4.0.0 and the 3.0.0 version loaded by Jest DOM
6.9.1. VPM preserves CRLF as one boundary with `includeEmptyLines` enabled.
Prefixes such as `$&` are literal. A count must be a non-negative safe integer.

See [the matcher checks](../../scripts/testing-library-conformance#reindenting-diagnostics)
and [measurements](bench/results).

In the isolated matcher comparison, preparing an incorrect-link message
took 12% less time on Node and 19% less on Bun than redent 3.0.0. This
measures the individual matcher with standalone formatting utilities.
The [Bun caller probe](../../scripts/testing-library-conformance#contest-links-and-bun)
documents a separate binding problem when using native matcher utilities.
