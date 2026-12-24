# vfast-wrap-ansi

Wrap styled terminal output for the Clack menus, notes and status messages
used by the Astryx CLI. Targets fast-wrap-ansi 0.2.2. The package uses
[vfast-string-width](../vfast-string-width) to count cells and
[vstrip-ansi](../vstrip-ansi) to separate terminal controls from their text.

~~~js
import { wrapAnsi } from "vfast-wrap-ansi"

wrapAnsi("Select a theme", 10)
// "Select a\ntheme"

wrapAnsi("A👨‍👩‍👧‍👦Bcd", 4, { hard: true, trim: false })
// "A👨‍👩‍👧‍👦B\ncd"
~~~

The default prefers whole words and removes padding at line boundaries.
Set wordWrap to false to fill each row, or hard to true to split words
too long for the terminal. Clack uses hard wrapping with trim set to false
to preserve indentation. Existing line breaks survive, with CRLF converted
to LF. Piped output with no column count has no width limit.

Hard breaks keep a flag, accented character or joined emoji together.
At four columns the upstream wrapper breaks the family in the second
example across four rows. A single glyph wider than the available space
occupies its own row. A zero or negative width after subtracting the
prompt prefix is treated as one column.

The wrapper closes active color, emphasis and OSC 8 hyperlink spans at
inserted breaks and restores them on the next row. This keeps prefixes
outside the active link or style. It recognizes common SGR attributes,
including palette and RGB colors. It does not emulate cursor motion, infer
the terminal's font or sanitize untrusted terminal input.

[Clack comparisons](../../scripts/cli-width-conformance#wrapping) ·
[Benchmarks](bench/results)
