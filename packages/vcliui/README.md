# vcliui

Terminal help layout for the MSW 2.7.5 CLI through yargs 17.7.2. Targets
cliui 8.0.1. VPM measures visible cells, strips control sequences for
padding calculations and wraps text with its terminal helpers.

```js
import create from "vcliui"

const help = create({ width: 80 })
help.span({ text: "--save", width: 13, padding: [0, 2, 0, 2] }, "Save the worker directory")
help.div({ text: "[boolean]", align: "right" })
console.log(help.toString())
```

Use `div` for rows and `span` to attach the next field when space allows.
Widths on flexible columns are computed on each render. Rendering with
cliui 8.0.1 can write the narrow width back into a shared column object.
VPM accepts frozen columns and reflows them at the current width.

The verified scope covers MSW help, missing-command output, options,
examples and type labels. The tests also exercise tabular input, alignment,
padding, borders and unwrapped rows. Exact output for arbitrary Unicode
layouts and older cliui 6 callers is outside this comparison. Terminal and
padding dimensions must be whole numbers no greater than one million.

[MSW checks](../../scripts/terminal-layout-conformance#msw-commands) ·
[Measurements](bench/results)
