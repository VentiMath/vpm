# vcontent-type

Independent Content-Type parsing, formatting and slice validation, targeting
`content-type` **3.1.1**. Zero runtime dependencies. Node.js 24+, Bun,
CommonJS/native ESM and bundled TypeScript declarations.

```js
const {parse, format, isTypeValid, isTokenValid} = require('vcontent-type');
// ESM: import {parse, format, isTypeValid, isTokenValid} from 'vcontent-type';
const content = parse('Text/HTML; Charset="UTF-8"');
content.parameters.charset = 'utf-16le';
format(content); // 'text/html; charset=utf-16le'
isTypeValid(content.type); // true
```

## Improvements and intentional differences

- Each result has a mutable **direct null-prototype** parameter dictionary.
  Upstream 2.1.0 and 3.1.1 share an intermediate prototype; modifying that prototype
  can suppress parameters in subsequent parses. Local tests reproduce this
  interference and check that VPM results remain isolated.
- Invalid header/format types, offsets and parse flags fail explicitly. Validators
  return false for invalid slice bounds or nonstrings, without invoking coercion.
- Formatting requires string values and ignores inherited/symbol keys. Errors
  do not echo invalid input. Public methods are immutable; parsed results remain
  mutable for Express's charset updates.
- Native searches skip plain quoted spans. Duplicate quoted values are scanned
  without building discarded strings. Comma searches are bounded to each segment
  so a long parameter list does not repeatedly scan the rest of the header.

These are tested behavioral differences, not claims of a demonstrated upstream
security vulnerability. No input-size limit is imposed here; callers still enforce
HTTP header limits. This is a new implementation, with comparison code only in
excluded fixtures.

## API and compatibility

### `parse(header, options?)`

`header` must be a primitive string. Returns `{ type, parameters, index }`:

- `type` and parameter names are lowercased; values retain their case.
- `parameters` is an independent, mutable null-prototype dictionary. The first
  occurrence of each case-insensitive name wins, including empty values.
- `index` is the absolute offset of the stopping delimiter, or `header.length`.

Options are an object or `null`/`undefined`:

| Option | Default | Meaning |
| --- | --- | --- |
| `parameters` | `true` | `false` stops before the first semicolon and returns an empty dictionary. |
| `comma` | `false` | `true` stops at a comma outside a quoted parameter value. |
| `start` | `0` | Integer offset from zero through `header.length`, inclusive. |

Provided flags must be booleans and a provided offset must be a number within
those bounds. Invalid arguments throw `TypeError`. Request/response objects and
boxed strings are not accepted. Unknown options are ignored.

```js
const header = 'text/html; profile="a,b", application/json;q=0.9';
const first = parse(header, { comma: true });
const second = parse(header, { comma: true, start: first.index + 1 });
second.type; // 'application/json'
```

Parsing preserves 2.1.0 and 3.1.1's **lenient extraction**: it is not a header syntax
validator. It accepts malformed media types, ignores incomplete parameters and
unterminated quotes, permits whitespace around `=`, and discards trailing text
after a closed quoted value. Only space and horizontal tab are treated as HTTP
optional whitespace. Commas and semicolons inside quotes remain part of the
value; backslash-escaped characters are unescaped. These rules and exact offsets
are checked against both upstream versions, including Unicode and malformed input.

### `format({ type, parameters? })`

Requires a valid string media type and, when provided, an object containing
string parameter values. `null` parameters mean no parameters. Arrays and
non-string values are rejected. Own enumerable string keys are serialized in
insertion order, preserving type/name/value casing. Inherited and symbol keys
are ignored. Neither the object nor its parameters are changed.

Names and media types follow the token grammar; values are quoted as needed,
with quotes and backslashes escaped. Horizontal tab and Latin-1 quoted text are
accepted. Other controls, DEL, and characters above U+00FF are rejected. These
rules follow [RFC 9110's token and quoted-string grammar](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.6).
Invalid input throws `TypeError`. Automatic value coercion is intentionally
removed; callers must convert numbers or other values themselves.

### `isTypeValid(value, start?, end?)` / `isTokenValid(value, start?, end?)`

The 3.1.1 validators check a nonempty media type (`type/subtype`) or token.
They inspect the half-open slice `[start, end)`; defaults are zero and string
length. Bounds must be integers with `0 <= start < end <= value.length`.
Invalid values/bounds return false, including boxed strings, fractions and NaN.
Only the HTTP ASCII token grammar is accepted; Unicode case folding cannot turn
an invalid character into a valid token.

## Verification

```sh
node --test packages/vcontent-type/test/content-type.test.cjs
bun test packages/vcontent-type/test/content-type.test.cjs
npm --prefix scripts/content-type-conformance ci --ignore-scripts
node scripts/content-type-conformance/run.cjs --upstream
node scripts/content-type-conformance/run.cjs
bun scripts/content-type-conformance/run.cjs
```

**18 local tests** cover 20,000 generated headers against both upstream versions,
3,000 format/parse round trips, every UTF-16 code unit in the current validators,
all offsets in an edge corpus, mutation isolation, long quoted inputs and a
10,000-field comma-mode list. Native ESM/CommonJS entries and declarations are
included in the installed-package checks.

The original 3.1.1 tests pass **127 cases** on Node and Bun. Five error-message
expectations are adapted to VPM's generic messages; rejected inputs, error types
and all other assertions remain unchanged. Without those adaptations the result
is 122 passing and precisely five message failures. The upstream controls pass
all 127. The [conformance record](../../scripts/content-type-conformance/verification.json)
records source hashes, adaptations, callers and exact archive checks.

Express, body-parser, type-is and negotiator still use the compatible 2.1.0
parse/format contract. Integration checks include UTF-16 JSON decoding, charset
rejection, quoted-comma Accept negotiation and response charset mutation. The
new validators are available to current 3.1.1 consumers without changing those
existing callers.

## Performance

```sh
node packages/vcontent-type/bench/compare.cjs
bun packages/vcontent-type/bench/compare.cjs
```

[Node](bench/results/node.json) and [Bun](bench/results/bun.json) records compare
3.1.1 in separate processes: four pairs, two same-upstream controls, hashes and
untimed result checks. No application throughput claim is made. Medians in
nanoseconds are upstream / VPM:

| Case | Node 24 | Bun 1.4.4 |
| --- | ---: | ---: |
| type only | 26 / 37 | 112 / 20 |
| charset | 117 / 185 | 137 / 182 |
| mixed case | 237 / 355 | 354 / 343 |
| type-is shortcut | 41 / 59 | 120 / 76 |
| quoted parameter | 217 / 367 | 205 / 359 |
| 4 KiB quoted value | 7,917 / 398 | 5,419 / 443 |
| escaped quoted value | 3,505 / 4,664 | 3,467 / 3,933 |
| duplicate quoted value | 7,938 / 370 | 5,485 / 407 |
| Accept item | 159 / 353 | 156 / 335 |
| format type | 20 / 25 | 101 / 102 |
| format charset | 91 / 93 | 108 / 122 |
| format quoted | 198 / 329 | 188 / 269 |
| type validation | 32 / 41 | 195 / 235 |
| token validation | 24 / 25 | 39 / 40 |

Long plain quoted values are about 20× faster on Node and 12× on Bun; ignored
large duplicates are about 21×/13× faster. Bun type-only parsing and the type-is
shortcut also improve. Common short Node parses retain 43–69% overhead; the
quoted-comma Accept case is about 2.2× slower on both runtimes. Escaped quoted
values remain 34% slower on Node and 14% on Bun. Node quoted formatting and type
validation retain measured overhead. Several small Bun format/validator changes
and mixed-case parsing do not clear process/control variation; see the records.

[Earlier measurements](bench/HISTORY.md) describe the prior implementation and
shared-process harness, not this rewrite.

## Packaging and provenance

Version **3.1.1** matches the current comparison target. Consumer release and
application adoption remain separate. A local archive can be built with
`npm pack ./packages/vcontent-type`; it contains six files: runtime, declarations,
README, provenance, license and package metadata. Tests, fixtures and benchmarks
are excluded.

The runtime is independently written. [PROVENANCE.json](PROVENANCE.json) pins the
original 3.1.1 source and test archives. The unchanged 2.1.0 npm runtime and 3.1.1
TypeScript source/CommonJS translation are retained only as excluded comparison
fixtures. MIT attribution remains in [LICENSE](LICENSE).
