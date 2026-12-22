# vcsstools-css-tokenizer

Independent CSS Syntax tokenizer targeting `@csstools/css-tokenizer` 4.0.3. Used here to test the style calculations behind jsdom. No runtime dependencies.

```js
import { tokenize, isTokenDimension, mutateUnit, stringify } from "vcsstools-css-tokenizer"
const tokens = tokenize({ css: "clamp(1rem, 10vw, 64px)" })
for (const item of tokens) {
  if (isTokenDimension(item) && item[4].unit === "vw") mutateUnit(item, "vi")
}
stringify(...tokens) // clamp(1rem, 10vi, 64px)
```

`tokenize` includes an EOF token. For incremental reads use `tokenizer` with `nextToken()` and `endOfFile()`. Each token holds its kind, original spelling, inclusive UTF-16 offsets and decoded details. Unicode ranges require `unicodeRangesAllowed: true`. Errors go to `onParseError` in the second argument. The diagnostic step labels are local. They differ from upstream's parser trace.

The scanner preserves supplementary characters where 4.0.0 can add a replacement character. Editing a dimension to use an uppercase exponent-like unit escapes its initial E so reparsing keeps the unit. Both controls turn 2 followed by E5 into the number 200000. Empty replacement identifiers throw. The stringifier joins all supplied token lists, including when passed separately.

The measured chart color case took less time on Bun. Seven other comparisons were inconclusive. These timings cover tokenization alone.

[Caller checks](../../scripts/testing-library-conformance#css-tokenization) · [Node and Bun benchmarks](bench/results)
