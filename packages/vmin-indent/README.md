# vmin-indent

Measure the smallest indentation among lines with content. The result is a
character count. Each tab counts as one character, independent of tab stops.

```js
import minIndent from "vmin-indent";
minIndent("    Final\n  Score\n"); // 2
```

Like min-indent 1.0.1, a participating line starts with zero or more ASCII
spaces or tabs followed immediately by a non-whitespace character. Blank
lines and lines beginning with other whitespace such as a nonbreaking
space after the margin are skipped. With no participating lines the result
is zero. CR, LF, CRLF, line separators and paragraph separators are supported.

The scan keeps constant working space, skips line bodies and can return
as soon as a line has no indentation. It needs no runtime dependencies.
CommonJS and ESM consumers get a callable function and TypeScript declarations.

See [Jest DOM comparisons](../../scripts/testing-library-conformance#minimum-indentation)
and [measurements](bench/results).

In the local paired measurements, unindented links took 81% less time on
Node and 82% less on Bun than min-indent 1.0.1. The multiline matcher detail
took 9% more time on Node and 36% less on Bun. For 96 lines, the difference
on Node was inconclusive and Bun took 52% less time. These cases measure
the helper alone.
