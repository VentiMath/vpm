# visaacs-cliui

Independent terminal column layout targeting **@isaacs/cliui 9.0.0**, with the
legacy callable/default entry used by the app's jackspeak 3.4.3. Zero dependencies;
Node 24 and Bun 1.4.4. Runtime code is written in house; upstream's bundled
wrapping, ANSI and Unicode helper implementations are not included.

```js
import {cliui} from 'visaacs-cliui';
const ui = cliui({width: 80});
ui.div('VentiMath tools');
ui.div({text: '--input', width: 20}, 'Directory containing problem resources');
console.log(ui.toString());
```

The verified root API supports `div`, `span`, `resetOutput`, `toString`, explicit
and shared column widths, left/center/right alignment, four-sided padding,
borders, disabled wrapping and the newline/tab layout DSL. Width defaults to the
terminal width or 80. The named `UI` constructor and `cliui` factory are available
from CommonJS and ESM; the callable CommonJS/default export also supports older
callers. `/min` is an alias to the same implementation, not a separate minified build.

ANSI colors and OSC-8 hyperlinks carry across wrapped lines without leaking into
neighboring columns. Unicode segmentation uses the runtime's `Intl.Segmenter`;
combining sequences and emoji clusters stay intact. East Asian wide ranges and
emoji take two terminal cells. Font-specific and ambiguous-width terminal
preferences are not detected. Wrapped text uses NFC, matching the target.

Corrections and deliberate differences:

- Hard wrapping preserves every glyph in colored text. Upstream 9 drops `els`
  from green `green labels` at width 3; both the older app control and VPM retain it.
- Center alignment keeps following columns at their allotted positions instead
  of expanding the centered column. Two upstream test expectations are explicitly
  adapted and recorded in the acceptance fixture.
- Zero-width guards used by jackspeak preserve preformatted indentation.
- Input column objects and padding arrays are copied. Rendering does not assign
  widths into them or leave stale inferred widths when the UI is resized.
- Unwrapped rows reserve the rendered column width on subsequent lines, including
  overflow and padding. This corrects the offsets of later columns on those lines.
- Invalid dimensions fail with a clear `RangeError`; a narrow column retains at
  least one content cell rather than crashing while drawing its border. Positive
  dimensions and padding are limited to one million cells each.

This implements the root help-layout API used by current/app jackspeak and the
app's glob CLI. The upstream fork's separately exported vendored helper modules
(`ansi-regex`, `ansi-styles`, `eastasianwidth`, `emoji-regex`, `string-width`,
`strip-ansi`, `wrap-ansi`) and undocumented rendering internals are outside the
verified public surface. This is not a blanket replacement for unscoped `cliui`
under yargs.

[Acceptance](../../scripts/cliui-conformance/README.md) includes complete caller
help output, pinned upstream expectations, generated layouts and fresh archives.
[Measurements](bench/README.md) report timing separately from correctness.
Built and tested; not yet publicly released or adopted by VentiMath.
