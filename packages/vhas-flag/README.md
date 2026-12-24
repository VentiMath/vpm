# vhas-flag

Exact command-line flag checks for Sass color selection. Sass Embedded 2.3.0 reads the compiler alertColor default from supports-color 8.1.1. VPM checks that path with vsupports-color and vhas-flag.

The function accepts a bare short flag, a long name or an already-prefixed token. It searches the given array or the current process arguments. The double-dash separator ends option processing. Combined short options and shell tokenization are outside scope.

```js
const has = require("vhas-flag")
has("color=256", ["sass", "--color=256"]) // true
```

One pass stops at the first match or option terminator. The default reads argv at call time. No CLI state is captured on import.

See the [has-flag 4.0.0 comparison](../../scripts/testing-library-conformance#has-flag), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
