# vstring-width

Independent terminal-column measurement targeting **string-width 9.0.0**, built
on `vstrip-ansi` and `vget-east-asian-width`. Node 24 and Bun 1.4.4 are verified.
The callable CommonJS export and ESM default are the same function.

```js
import stringWidth from 'vstring-width';
stringWidth('字 e\u0301 👩‍👩‍👧‍👦'); // 7
stringWidth('±', {ambiguousIsNarrow: false}); // 2
```

The two options are `ambiguousIsNarrow` (default true) and
`countAnsiEscapeCodes` (default false). Empty and non-string inputs return zero,
matching the current runtime contract. Public declarations accept strings.
ANSI is stripped before grapheme segmentation, including controls between a base
character and its combining marks. Unlike upstream's ESC/CSI-only shortcut,
standalone C1 control strings are also recognized and take no columns.

A single cluster inspection handles visible code points, emoji presentation,
regional indicators, modifiers, Hangul blocks, Indic joiners and prepended
concatenation marks. Native `Intl.Segmenter` and Unicode properties supply cluster
and emoji data; the owned width lookup supplies pinned Unicode 18 width data.
Malformed UTF-16 is measured as replacement characters. Kirat Rai vowel runs
are handled independently of differences in the runtime's segmentation tables.
There is no copied upstream runtime, emoji-regex dependency or string-width
runtime dependency.

This follows terminal width policy; it does not measure font pixels or promise
identical rendering in every terminal. Tabs and controls contribute zero. Spacing
marks and stray modifiers can contribute columns within a grapheme. Ambiguous
width defaults to narrow, and variation selectors can change emoji presentation.
It is not a byte-length or simple count-of-graphemes function.

[Acceptance](../../scripts/string-width-conformance/README.md) includes all 466
original upstream test groups, 36,348 mixed-script comparisons, actual Ionic
formatting callers, large-input tests, installed packages and types.
[Measurements](bench/README.md) distinguish timing from compatibility.
Built and tested; publication and application adoption remain separate.
