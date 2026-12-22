# vcsstools-css-parser-algorithms

A component-value parser for the CSS colors and sizing expressions in jsdom. Targets `@csstools/css-parser-algorithms` 4.0.3 and uses the VPM CSS tokenizer as its only runtime dependency.

```js
import { tokenize } from "vcsstools-css-tokenizer"
import { parseCommaSeparatedListOfComponentValues, stringify } from "vcsstools-css-parser-algorithms"

const items = parseCommaSeparatedListOfComponentValues(
  tokenize({ css: "var(--chart, #367), rgb(30 40 50)" })
)
items.length // 2
stringify(items) // "var(--chart, #367), rgb(30 40 50)"
```

The single-value entry expects one component, including any whitespace or comment nodes. The list parser preserves all source tokens except EOF. The comma-list entry keeps trailing empty groups, matching 4.0.3. The application’s 4.0.0 drops the final empty group.

Incomplete nesting is recoverable. For example, `f([2` reports two missing delimiters through `onParseError` and serializes back to `f([2`. Both comparison versions throw while stringifying this input. Call `normalize()` on each unfinished container to supply its missing close. Diagnostic step names are local.

Parsing, visiting, replacement and CSS text output use explicit stacks. The tests reach 12,000 nested functions. Ordinary JavaScript JSON serialization still has a nesting limit. The supported scope covers component values, including sibling deletion while walking. Stylesheet parsing, selector matching and the cascade belong to callers.

The isolated comparisons use the same pre-tokenized inputs. Three Node cases took 57–60% less time, and the fourth was inconclusive. The four Bun cases took 38–40% less time.

[Caller checks](../../scripts/testing-library-conformance#css-component-values) · [Node and Bun benchmarks](bench/results)
