# vcsstools-css-calc

An independent implementation of the CSS arithmetic used by jsdom’s style and color code. Targets `@csstools/css-calc` 3.4.4 and checks the application’s 3.1.1. The runtime uses VPM’s tokenizer and component parser.

```js
import { calc } from "vcsstools-css-calc"
calc("calc((18px - 2px) / 2)") // "8px"
calc("calc(1in + 2px)", { toCanonicalUnits: true }) // "98px"
calc("calc(100% - 2rem)") // "calc(100% - 2rem)"
```

The evaluator reduces nested arithmetic, comparisons, rounding, trigonometric and exponential functions. Compatible absolute lengths, angles, times and frequencies can convert to a common unit. Relative units require the same unit on each term. Variable substitution, browser environment values and layout-dependent conversions stay with the caller. Percentages in comparison functions require `rawPercentages`.

`calcFromComponentValues` updates the supplied component lists in place. The string entry preserves text outside solved expressions. Edited units are escaped when needed, so a dimension with unit E5 remains a dimension after serialization. Both reference versions can turn it into an exponent.

The supported scope excludes random caching, calc-mix, device-pixel rounding and compound-unit algebra. Unsupported operations remain in the expression. Precision affects the serialized result. Diagnostic callbacks cover invalid sums and differences of numbers and dimensions.

Across five isolated string operations the recorded medians took 44–63% less time on Node and 40–54% less on Bun. The measurements exclude browser layout and application startup.

[Caller checks](../../scripts/testing-library-conformance#css-calculations) · [Node and Bun benchmarks](bench/results)
