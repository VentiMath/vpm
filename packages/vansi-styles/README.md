# vansi-styles

Terminal styles for highlighted Testing Library diagnostics. This independent
implementation provides the style table used by pretty-format 27.5.1, alongside
the named palettes and underline support of ansi-styles 7.0.0. No runtime
dependencies.

```js
import styles, { foregroundColorNames } from "vansi-styles";

const { open, close } = styles.cyan;
console.log(open + foregroundColorNames.join(", ") + close);
```

CommonJS consumers can access `require("vansi-styles").cyan` directly.
Every enumerable entry is an open/close pair. Helpers and groups are
non-enumerable so theme lookups can enumerate only the styles.

The `color`, `bgColor` and `underlineColor` groups each offer `ansi` for
standard foreground codes (30–37 or 90–97), `ansi256` for palette indices,
and `ansi16m` for RGB channels. Indices and channels must be integers in
0–255. Out-of-range and non-numeric values raise `RangeError`. Convert
a hex color with `hexToRgb`, `hexToAnsi256` or `hexToAnsi`. As in the
reference implementation, a hex number is read without leading zeros.
Use strings for colors with leading zeros.

VentiMath's test formatter uses the 5.2.0 palette. Existing names keep their
escape sequences. Version 7 adds styles and orders aliases differently.
The package emits strings and leaves color enablement and terminal capability
detection to the caller.

See [comparisons](../../scripts/testing-library-conformance/README.md#diagnostic-colors),
[measurements](bench/results/README.md) and [provenance](PROVENANCE.json).
