# vcsstools-css-syntax-patches-for-csstree

CSS grammar updates for CSS Tree 3.2.1. Pass `next` to `cssTree.fork(next)` as cssstyle does when jsdom tests assign inline styles.

The patch extends the existing color, sizing and display rules. It generates relative channels by color space and tightens numeric ranges for grid lines, gaps, line heights, border widths and flex factors. CSS Tree still provides its own parser and unmodified definitions.

This is the declaration subset used by the tested callers. It does not supply a full draft catalog, at-rule updates, or a replacement parser. The target is 1.1.17. Like that version it accepts two-keyword math display values absent from the 1.1.0 patch.

[Caller checks](../../scripts/testing-library-conformance#css-syntax-patches) · [Node and Bun benchmarks](bench/results)
