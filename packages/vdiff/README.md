# vdiff

Compare proposed problem wording and manuscript revisions. The independent
implementation covers `diffWords`, `diffWordsWithSpace` and `diffLines` from
diff 9.0.0 with no runtime dependencies.

```js
import { diffWords, diffLines } from 'vdiff';

const changes = diffWords('Find the sum.', 'Find the product.');
// Each fragment has { value, count, added, removed }.
const revision = diffLines('Start\nx = 1\nEnd', 'Start\nx = 2\nEnd');
```

CommonJS exposes the same named functions. Browser, Node 24 and Bun 1.4.4 are
checked. The package is built and tested; publication and application adoption
are separate steps.

## Line comparison

`diffLines` groups adjacent rows by change. Each fragment carries `count`,
`value`, `added` and `removed`. Advance the old source line by the count for
every fragment except additions. Advance the new line for every fragment
except removals. A final newline terminates its line without adding another
row. Blank lines count, and default output preserves LF, CRLF and the last
unterminated row.

`stripTrailingCr` normalizes CRLF to LF before comparison. `newlineIsToken`
counts line terminators separately. `ignoreWhitespace` trims line content for
matching. `ignoreNewlineAtEof` ignores a closing LF when neither of those
last two modes is enabled. The output uses the new spelling for matches.
Case folding, one change per token, bounds and callbacks also work on lines.

## Word comparison

`diffWords(oldText, newText, options?)` ignores whitespace when matching words,
retains punctuation tokens and returns the new spelling/spacing for common
text. `diffWordsWithSpace` includes whitespace in the comparison, so joining
all non-added fragments reconstructs the original text and joining all
non-removed fragments reconstructs the new text. The default word mode does
not promise that reconstruction property because whitespace changes are ignored.

Both support `ignoreCase`, `oneChangePerToken`, `maxEditLength`, `timeout` and
`callback`. Word mode also accepts a word-granularity `Intl.Segmenter` and the
legacy `ignoreWhitespace: false` switch to the whitespace-aware mode. ICU
segment boundaries can vary between runtimes; controls run within each runtime.
Per-token word output follows upstream's surrounding-whitespace convention:
neighboring fragments can include overlapping spaces.

An edit bound or deadline returns `undefined` when exhausted, never a partial
diff. A callback (in options or as the third argument) runs asynchronously and
receives the same result; the immediate return value is `undefined`. Callback
work cooperatively yields between edit-depth waves. Tokenization and result
assembly still run synchronously; this is not a worker-thread API or a hard
wall-clock budget. For adversarial large texts, set `maxEditLength` or `timeout`.
The edit frontier can still require quadratic work on difficult overlapping text.

Bounds are validated: `maxEditLength` is a nonnegative safe integer or
`Infinity`; `timeout` is a nonnegative number or `Infinity`. Invalid input,
callbacks and bounds throw `TypeError`. Unlike upstream's coarse timer,
`timeout: 0` deterministically allows an already-equal token sequence but no
changed search. These are intentional validation/deadline differences.

## Version and scope

The app pins diff **8.0.3**. Both comparison versions treat multiplication
and division signs as punctuation and preserve a soft hyphen inside a word.
Default line changes match both versions in the generated cases.

Patch generation/application, character/array/JSON/CSS/sentence diffs and
custom `Diff` classes are not exported. No production problem records or private
application source are included in the tests.

The implementation keeps source spans and linked edit runs instead of rebuilding
text from normalized words. Large inputs with entirely disjoint token sets
have a linear path rather than an edit-distance frontier. Default tokenization
and whitespace placement are verified against unmodified public API controls.

[Conformance and consumer checks](../../scripts/diff-conformance/README.md)
cover exact fragments, Unicode, TeX, callback scheduling, bounds, Chrome and
packed installs. [Benchmarks](bench/results/README.md) compare word and line edits
in isolated processes, including identical-source controls; results do not
establish application-level speedups.
