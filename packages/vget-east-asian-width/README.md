# vget-east-asian-width

Independent, dependency-free implementation of the **get-east-asian-width 1.7.0
public API**, using pinned **Unicode 18.0.0** East Asian Width data. Node 24 and
Bun 1.4.4 are verified. Both ESM and CommonJS export the same named functions.

```js
import {eastAsianWidth, eastAsianWidthType} from 'vget-east-asian-width';
eastAsianWidth('字'.codePointAt(0)); // 2
eastAsianWidthType('字'.codePointAt(0)); // 'wide'
eastAsianWidth('Ω'.codePointAt(0)); // 1
eastAsianWidth('Ω'.codePointAt(0), {ambiguousAsWide: true}); // 2
```

The six categories are `neutral`, `narrow`, `ambiguous`, `halfwidth`, `wide` and
`fullwidth`. Wide/fullwidth characters occupy two columns; other categories
occupy one unless ambiguous-as-wide is requested. The default is **false**,
matching upstream runtime behavior and correcting its declaration comment.
Inputs must be safe integers. For compatibility, safe integers outside Unicode
are neutral/one column; invalid numeric values and other types throw TypeError.

This is a code-point property lookup. Grapheme clusters, combining marks, emoji
sequences, ANSI stripping and whole-string terminal width belong to its caller.
The undocumented upstream underscore helpers are not part of this public scope.

Runtime code and the generator are independently written. The generator reads
Unicode's normative data, deduplicates mixed 256-code-point pages and represents
uniform pages by category. The generated table is 13,066 bytes; the directory
occupies 8,704 bytes in memory, plus 12,032 category characters and small module
overhead. It does not depend on the host's ICU version or perform network reads.
Unicode data retains its [license](UNICODE-LICENSE).

[Acceptance](../../scripts/east-asian-width-conformance/README.md) covers every
Unicode code point, both width modes, all seven pinned upstream test groups,
unchanged string-width 9.0.0/8.1.0 callers, invalid inputs, package installs and
types. [Benchmarks](bench/README.md) retain isolated samples and control noise.

This is the foundation for the current string-width API. VentiMath's recorded
CLI dependency graph still has older string-width 4/5 callers; replacing those
and the existing visaacs-cliui helper is separate work. Built and tested;
publication and application adoption remain pending.
