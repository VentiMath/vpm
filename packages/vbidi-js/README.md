# vbidi-js

Computes the base direction used by `:dir()` in jsdom. The factory returns
`getEmbeddingLevels(text, direction)` with a `paragraphs` array. Each entry
has inclusive UTF-16 offsets and a base level of 0 (LTR) or 1 (RTL).
`firstStrong(text)` returns the first paragraph's direction or `null` if
there is no strong character outside an isolate.

```js
const bidi = require("vbidi-js")()
bidi.getEmbeddingLevels("😀שלום").paragraphs // [{ start: 0, end: 5, level: 1 }]
```

The scan follows [UAX #9, P1–P3](https://www.unicode.org/reports/tr9/tr9-52.html)
and reads supplementary characters as whole code points. Both compared
versions of bidi-js interpret the leading emoji in this example as strong LTR.
The scope ends at paragraph metadata. Character embedding levels, visual
reordering, mirroring and bracket resolution are outside this package.
The benchmark measures time to obtain paragraphs. Upstream also computes
the character levels, so the timings apply only to this caller.

## Direction data

`classes.json` stores boundaries for the direction classes needed by the scan.
Download [DerivedBidiClass.txt](https://www.unicode.org/Public/18.0.0/ucd/extracted/DerivedBidiClass.txt)
and [BidiCharacterTest.txt](https://www.unicode.org/Public/18.0.0/ucd/BidiCharacterTest.txt)
into one directory. From the workspace root run
`node packages/vbidi-js/tools/unicode.cjs <directory>` to verify the checksums,
table and paragraph vectors. Add `--write` to regenerate the table.
See [Unicode license](UNICODE-LICENSE.txt).

[Caller checks](../../scripts/testing-library-conformance#paragraph-direction) · [Node and Bun benchmarks](bench/results)
