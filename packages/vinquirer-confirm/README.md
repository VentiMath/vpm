# vinquirer-confirm

Interactive yes/no questions for the MSW 2.7.5 worker initializer. The target
is @inquirer/confirm 5.1.21. This path runs during setup.

```js
import confirm from "vinquirer-confirm"

const save = await confirm({
  message: "Save this worker directory?",
  default: false,
  theme: { prefix: "?" }
})
```

CommonJS callers use `require("vinquirer-confirm").default`. An initial Y or
N in either case selects the answer. Enter accepts the edited value. Other
initial characters and empty input use the default, which is true when
omitted. Tab switches to the opposite choice. A transformer changes only
the text displayed after confirmation. The result is always a boolean on
success.

[vinquirer-core](../vinquirer-core) handles streams, widths, themes and
cancellation. Pass `{ input, output, signal, clearPromptOnDone }` as the
second argument as needed. Closed input, interruption, cancellation and
formatter failures reject the promise without a successful reply. Unicode
line breaks can differ at narrow widths because VPM counts terminal cells.

[MSW setup checks](../../scripts/terminal-layout-conformance#inquirer) ·
[Measurements](bench/results)
