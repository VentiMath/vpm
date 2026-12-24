# vfast-string-width

Measure terminal columns for Clack menus and notes in the Astryx CLI.
Targets fast-string-width 3.0.2. The default ES module export and CommonJS
entry point are the same function.

~~~js
import columns from "vfast-string-width"

columns("\x1b[36m◆\x1b[0m  Theme") // 8
columns("日本語") // 6
columns("👋🏽\tA", { tabWidth: 2 }) // 5
~~~

Full labels and prefixes use the same
[vfast-string-truncated-width](../vfast-string-truncated-width) measurement.
The five options are controlWidth (0), tabWidth (8), regularWidth (1),
wideWidth (2) and emojiWidth (2). Fractional and zero widths are supported.
Tabs have a fixed width. The result is the sum across the input. To measure
multiple rows separately, split on line breaks first.

This API measures display columns. It does not run cursor commands, query
the terminal font or return slice offsets.

[Clack comparisons](../../scripts/cli-width-conformance#full-labels) ·
[Benchmarks](bench/results)
