# vstrip-ansi

Independently written, dependency-free terminal control stripping targeting
**strip-ansi 7.2.0**, with the currently resolved **ansi-regex 6.6.0** vocabulary.
The app's strip-ansi 6.0.1 Ionic callers are checked separately. Node 24 and Bun
1.4.4 are verified.

```js
import stripAnsi from 'vstrip-ansi';
stripAnsi('\u001b[31mError\u001b[m'); // 'Error'
stripAnsi('\u001b]8;;https://example.test\u0007Link\u001b]8;;\u0007'); // 'Link'
```

CommonJS exports the callable function; ESM exports the same function as default.
Input must be a primitive string, matching the current API. Non-string values
throw `TypeError`; the older 6.x permissive behavior is not retained.

The scanner recognizes CSI colors/cursor controls, OSC links/titles, terminated
DCS/SOS/PM/APC strings, supported short escapes, character-set escapes and Linux
palette commands. Both seven-bit and supported eight-bit introducers work.
Plain Unicode, whitespace and unknown/incomplete text remain unchanged. Opaque
control strings stop at cancellation or an unexpected control; nested terminal
passthrough protocols are not decoded.

Why this does not simply call `stripVTControlCharacters`: tested Node and Bun
versions differ on valid sequences. Bun leaves parts of links with spaces and
colon-delimited colors; Node can consume visible text after a short cursor-save
escape and leave palette data behind. The independently written scanner uses
neither runtime's stripping implementation nor a copied upstream regex.

It also corrects strip-ansi's fast-path omission: standalone C1 OSC/DCS strings
are stripped without requiring an unrelated ESC or CSI elsewhere in the input.
[Reproductions](../../scripts/strip-ansi-conformance/README.md) retain actual
upstream, native and VPM results on both runtimes. Scanning advances through each
control or malformed payload without recursive backtracking or rescanning a
long unterminated string for every introducer.

[Acceptance](../../scripts/strip-ansi-conformance/README.md) includes 80,209
comparisons, all eight pinned upstream tests, unchanged Ionic formatting callers,
large malformed inputs, strict types and fresh npm/Bun package installs.
Complete CSI and OSC 8 hyperlinks share one replacement pass; unusual or
malformed controls retain the original-text scanner. This removes the earlier
2.8–3.5× repeated-hyperlink regression without changing cancellation behavior.
[Measurements](bench/README.md) retain isolated samples, remaining overhead and control noise.
`stripAnsi.segments(text)` is a VPM extension returning lossless `[text, control]`
pieces. Layout callers can preserve recognized controls without maintaining a
second recognizer; concatenating non-control pieces equals `stripAnsi(text)`.

Built and tested; publication and application adoption remain separate.
