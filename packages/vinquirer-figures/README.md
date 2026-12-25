# vinquirer-figures

Prompt symbols for Inquirer 10.3.2 in the MSW 2.7.5 setup CLI. Compatible with
the confirmation theme and separator paths of `@inquirer/figures` 1.0.15.

```js
import figures, { fallbackSymbols, replaceSymbols } from "vinquirer-figures";

const finished = figures.tick + " Saved";
const rule = figures.line.repeat(14);
const plain = replaceSymbols("✔ Saved", { useFallback: true });
```

The default export selects a frozen symbol set at import time. The Linux
virtual console and traditional Windows consoles get the fallback set.
Recognized Windows terminal hosts such as Windows Terminal and VS Code
get the main set. Both sets are also available as `mainSymbols` and
`fallbackSymbols`. CommonJS consumers use `require("vinquirer-figures").default`.

Inquirer reads `tick` for completed confirmations and `line` for separators.
MSW overrides the prefix with a yellow question mark, so a default tick
should never replace it in the setup question. The package also exposes status, selection and navigation glyphs listed in
[PromptSymbols](index.d.cts). It omits the extended typesetting and box
drawing catalog. `replaceSymbols(text, { useFallback })` converts the supported
glyphs in one pass, defaulting to the selected terminal mode. It leaves
unrecognized characters unchanged.

[Host and caller comparisons](../../scripts/terminal-layout-conformance#inquirer) ·
[Node and Bun measurements](bench/results)

The initialization benchmarks execute precompiled CommonJS code with fresh
exports. They exclude disk access and parsing. Inquirer sets the completion
prefix once when loading its theme. A prompt does not pay that cost on every
redraw. The separator case uses Inquirer's own constructor. Explicit fallback
conversion is a separate optional operation.
