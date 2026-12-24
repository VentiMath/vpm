# vwrap-ansi

Wrap a styled terminal message to a column limit. The API targets
`wrap-ansi` 11.0.0. CommonJS callers receive the same function as ESM imports.

```js
import wrapAnsi from 'vwrap-ansi';

wrapAnsi('copy web assets to ios', 10); // 'copy web\\nassets to\\nios'
wrapAnsi('abc  defgh', 3, { wordWrap: false, trim: false });
// 'abc\\n  d\\nefg\\nh'
```

Whole words may exceed the limit by default. Use `hard: true` to split long
words at grapheme boundaries. Use `wordWrap: false` to fill rows, even if
that splits a short word. It takes precedence over the long-word policy.
Ionic trims row padding. Inquirer instead uses `trim: false` and preserves
indentation for prompt redraws.

The implementation shares [VPM's line layout](../vfast-wrap-ansi) with
Astryx prompts. It expands tabs on the original line at eight-column stops
before wrapping. [vstring-width](../vstring-width) measures the intervening
text. [vstrip-ansi](../vstrip-ansi) separates text from commands, keeping
hyperlink destinations intact. New soft breaks close and reopen active
styles and links. CRLF becomes LF and visible text uses NFC.

## Application scope

The [caller checks](../../scripts/terminal-layout-conformance) cover Ionic
terminal formatting, CLIUI option tables and Inquirer prompt lines with
versions 6.2.0, 7.0.0 and 8.1.0 in the application graph. They also exercise
all four VPM layout helpers together through Ionic. The [measurements](bench/results)
identify the reference version on each row.

Some old versions leave tabs intact or split joined emoji. This wrapper
expands visible tabs and keeps a glyph wider than the row intact on its own
line. Nonpositive limits leave one column available. Styled padding can emit
redundant, visually empty style pairs at a trimmed break. Cursor motion,
terminal emulation and sanitizing untrusted text are outside this scope.
