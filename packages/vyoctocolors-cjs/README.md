# vyoctocolors-cjs

Terminal colors for Inquirer 10.3.2 and its MSW 2.7.5 worker setup prompt.
This package implements the 41 formatters in `yoctocolors-cjs` 2.1.3 without
runtime dependencies. Both CommonJS and ES modules are supported.

```js
import colors, { bold, cyan } from "vyoctocolors-cjs";

const message = bold("Save the worker directory?");
const answer = cyan("Yes");
const hint = colors.dim("Press " + bold("Enter") + " to confirm");
```

The runtime's terminal color check selects the palette at import time.
Disabled formatters return their input unchanged. With color enabled, the
formatter reopens its style after a matching closing sequence. Bold and dim
share a reset, so an inner intensity change ends before the outer one resumes.
Newlines, unrelated controls and user text pass through unchanged.

The supported input is a string. These helpers add formatting to trusted
terminal output. They do not parse arbitrary terminal commands.

[Prompt checks](../../scripts/terminal-layout-conformance#inquirer) ·
[Node and Bun measurements](bench/results) · [Style names](index.d.cts)

The Inquirer setup question measured 15 vs 12 ns without color and 72 vs
67 ns with color on Node 24.22.1. The Bun 1.4.4 runs did not establish a
consistent timing difference. These figures measure prompt formatting alone.
