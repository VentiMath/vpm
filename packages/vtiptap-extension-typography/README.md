# vtiptap-extension-typography

Type `3 x 4` in a Tiptap paragraph to get `3 × 4`. The editor waits for a
digit after `x`, so a variable at the end of a term stays intact. The three
fraction shortcuts require whitespace after the fraction and whitespace or
the start of a block before it. A date or a longer fraction such as `11/2`
stays intact.

```ts
import { Typography } from "vtiptap-extension-typography"

const extensions = [Typography.configure({ emDash: false, multiplication: "·" })]
```

The unconfigured extension covers the 22 shortcuts from Tiptap 3.35.3,
also checked against the 2.11.7 extension on Core 2.27.2. These include
quotes and apostrophes, punctuation, arrows, symbols, fractions, products
and square and cube powers. The host runs them during typing and owns
undo and the code guard. Loading HTML and pasting text do not retroactively
apply shortcuts. These rules have no knowledge of math delimiters.

Use a string to replace a shortcut's output or `false` to disable it.
An explicit `singleQuotes.rtl` or `doubleQuotes.rtl` pair takes precedence
over individual quote options. In an RTL editor the defaults swap opening
and closing quotes. Named factories such as `oneHalf()` and `ellipsis()`
also work individually.

The multiplication matcher checks each digit run from its beginning.
Long numbers without an `x` avoid retrying the same suffix for each digit.

[Editor comparisons](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
