# vlz-string

Testing Playground URL compression for DOM diagnostics. VentiMath uses Testing Library for site tests. The screen.logTestingPlaygroundURL helper compresses unindented element markup for a shareable diagnostic link.

compressToEncodedURIComponent accepts a JavaScript string and emits the URL alphabet consumed by Testing Playground. Decompression, storage encodings and other compression formats are outside the verified path.

```js
const { compressToEncodedURIComponent } = require("vlz-string")
compressToEncodedURIComponent("<main>Practice</main>")
```

Dictionary transitions use numeric pairs of prefix identifier and UTF-16 unit, avoiding repeated string concatenation. The contract checks exact bytes and independent decompression. No page data is sent to the playground.

See the [lz-string 1.5.0 comparison](../../scripts/testing-library-conformance#lz-string), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
