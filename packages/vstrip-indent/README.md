# vstrip-indent

Remove a common leading margin from multiline text. The margin comes from
[vmin-indent](../vmin-indent), the sole runtime dependency. Each space or
tab counts once. Shorter blank lines keep their whitespace. Line endings,
relative indentation and trailing spaces on content lines are preserved.

```js
import stripIndent, { dedent } from "vstrip-indent";
stripIndent("  Label\n    Value\n"); // "Label\n  Value\n"
dedent("\n  Label\n    Value\n"); // "Label\n  Value"
```

The default export targets both strip-indent 4.1.1 and the 3.0.0 API in
Jest DOM's redent caller. It caches patterns for widths up to 32 characters. Wider margins use a single fixed pattern.
CommonJS exposes the same callable and its `dedent` property.

The named `dedent` helper removes surrounding blank lines and returns an
empty string for whitespace-only input. In 4.1.1 a final whitespace-only
line can remain in all-blank text. VPM also handles standalone CR, line
separator and paragraph separator at the boundaries. The default export
keeps the original outer line breaks.

See [comparisons](../../scripts/testing-library-conformance#stripping-margins)
and [measurements](bench/results).
