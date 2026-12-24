# vfast-string-truncated-width

Terminal column counts and UTF-16 slice boundaries for Astryx CLI prompts.
Targets fast-string-truncated-width 3.0.3. Uses the Unicode tables in
[vget-east-asian-width](../vget-east-asian-width). No external runtime packages.

```js
import measure from "vfast-string-truncated-width"

const label = "A界BCD"
const options = { limit: 4, ellipsis: "…" }
const result = measure(label, options)
const line = label.slice(0, result.index) + (result.ellipsed ? options.ellipsis : "")
// A界…
```

`width` counts the retained text, excluding the optional suffix. `index`
includes any terminal escapes before the cut. `truncated` records overflow.
`ellipsed` means the reserved suffix fits, even when its text is empty.
Use `ellipsisWidth` to supply the suffix cost. Without a limit the function
measures the entire string, as fast-string-width does for Clack.

The third argument accepts `controlWidth` (0), `tabWidth` (8), `regularWidth`
(1), `wideWidth` (2) and `emojiWidth` (2). Use nonnegative column counts.
Tabs have fixed width. CSI sequences and OSC hyperlinks occupy no columns.
The caller is responsible for closing any style or link that spans the cut.
This package does not emulate cursor movement or terminal-specific fonts.

Two intentional differences from 3.0.3 affect limited output. A wide character
or tab that cannot fit leaves the actual prefix width in the result. A cut
after an opening style can retain its offset even when the suffix consumes
all available columns. [Caller comparisons](../../scripts/cli-width-conformance)
cover both cases. [Benchmarks](bench/results) measure the helper in isolation.
