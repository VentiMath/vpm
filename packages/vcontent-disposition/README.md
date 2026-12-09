# vcontent-disposition

Independently implemented Content-Disposition creation, parsing and formatting.
The current API target is **content-disposition 3.1.0**; Express 5.3.0's download
and attachment calls are verified too. Zero runtime dependencies, Node 24 and
Bun, named CommonJS/ESM exports and self-contained TypeScript declarations.

```js
const { create, parse, format } = require('vcontent-disposition');
// ESM: import { create, parse, format } from 'vcontent-disposition';
create('report.pdf'); // attachment; filename=report.pdf
parse(create('雪.txt')).parameters.filename; // '雪.txt'
format({ type: 'inline', parameters: { filename: 'report (1).pdf' } });
// inline; filename="report (1).pdf"
```

## Design and compatibility

The runtime in [headers.cjs](headers.cjs) is an independent implementation;
upstream code is retained only in test fixtures. A bounded header scanner handles
quoted pairs, multipart escaping and extended-parameter precedence. Formatting
captures each own property once before validation and emission.

- Every parsed map has a direct null prototype; parses share no mutable ancestor.
- Current 3.1.0 parsing preserves the first empty value and normalizes decoded
  extended parameters to their base name. This intentionally replaces the older
  behavior that also exposed the raw extended key.
- Case-insensitive duplicate names are rejected during formatting. An explicit
  extended value wins over an automatically generated duplicate. These existing
  VPM safeguards intentionally differ from 3.1.0's serializer.
- Types, flags, fallback strings and parameter values are validated without
  implicit coercion. Getters are read once, exports are frozen, and VPM's own
  validation errors do not echo input values.
- Malformed encodings retain ordinary fallbacks. This is lenient extraction,
  not a filename sanitizer or strict header validator.

The five named functions follow the current API. The old callable 0.x/1.x export
is not implemented. Unknown option keys are ignored. Neither upstream nor VPM
has runtime dependencies, so this is not a dependency-count reduction.

## API

### `create(filename?, { type?, fallback? }?)`

Returns a header string. `type` defaults to `attachment` and must be a nonempty
HTTP token. A missing filename produces only the disposition type; an empty
string produces `filename=""`. A supplied fallback is validated even when the
filename is omitted.

`fallback` defaults to `true`, replacing each non-printable-ASCII UTF-16 code unit
with `?` when a fallback is needed. A string supplies an explicit printable-ASCII
fallback. `false` omits the fallback when extended encoding is needed; ordinary
ASCII filenames still use `filename`. Filenames containing a `%HH` sequence use
extended encoding to avoid ambiguity, except when an explicit fallback equals
the filename (the existing upstream override). Quotes and backslashes are escaped in
ordinary quoted values. Control characters in a filename are encoded in the
extended value and replaced in the automatic fallback, never emitted literally.

Path handling belongs to the caller: this function does not remove directories.
Express applies its own basename handling before calling it. Lone UTF-16
surrogates throw `URIError` during extended encoding, as in both upstream versions.

### `parse(header, { extended?, multipart? }?)`

Returns `{ type, parameters }`. Type and parameter names are lowercased; the
parameter map is mutable and has no prototype. The first occurrence of each name
wins, except a successfully decoded extended value takes precedence over its
ordinary counterpart regardless of their relative order. A successfully decoded `name*` is normalized to `name`; the raw extended key
is not retained, matching 3.1.0. Undecodable extended fields remain available
under their original keys.

`extended` defaults to `true`; `false` keeps only raw parameters. `multipart`
defaults to `false`. Both flags must be booleans when supplied.

Normal quoted values unescape backslash pairs. Multipart quoted values decode
`%22`, `%0D`, and `%0A` case-insensitively, retaining literal backslashes. Quoted
extended values are not decoded, matching upstream. The multipart option controls
quoting; it does not turn off extended decoding, which is controlled separately.

This is **lenient extraction**, not a strict header validator: invalid type/name
syntax is retained, incomplete parameters and unterminated quotes are discarded,
trailing text after a closed quote is skipped, and space/tab around separators
is ignored. Do not use it as a filename/path sanitizer.

### `format({ type, parameters? }, { extended?, multipart? }?)`

Requires a nonempty HTTP-token type and an optional object of string parameter
values. `null` parameters mean no parameters. Own enumerable string keys are
serialized in insertion order, retaining casing. Inputs are not mutated.

Normal mode emits tokens directly, quotes printable ASCII/Latin-1 values, and
uses extended UTF-8 encoding for other values. `extended: false` rejects values
that need extended encoding. An explicitly encoded `name*` takes precedence
when `name` needs automatic encoding. An ordinary ASCII fallback and its
extended counterpart can both be emitted. Duplicate names differing only by
case throw `TypeError`. Values that need encoding under a name already ending
in `*` also throw; already encoded values should be passed as strings.

`multipart: true` always quotes values and escapes CR, LF, and quotes as `%0D`,
`%0A`, and `%22`, preserving Unicode and backslashes. This follows the upstream
multipart mode, which is distinct from normal HTTP response-header formatting.

### `encodeExtended(value)` / `decodeExtended(value)`

Encoding returns `UTF-8''` followed by percent-encoded text, with the additional
escapes required for extended HTTP parameters. Lone surrogates throw `URIError`.
Decoding supports UTF-8 (including the existing `utf8` alias) and ISO-8859-1;
unsupported charsets, missing delimiters, invalid UTF-8, or malformed percent
escapes return `undefined`. Empty encoded strings decode to `''`.

Decoding deliberately preserves upstream's tolerance of raw spaces/non-ASCII
characters and ignores the language component. It is not full RFC syntax
validation. Returning `undefined` for broken encoded values lets parsing retain
a valid ordinary fallback. See [RFC 8187](https://www.rfc-editor.org/rfc/rfc8187.html)
for encoding and recovery rules, and
[RFC 6266](https://www.rfc-editor.org/rfc/rfc6266.html) for response headers.

## Validation

25 local tests cover generated inputs, current and historical differential
cases, null-prototype isolation, duplicate precedence, single getter reads,
Unicode, malformed escapes, quoting, multipart recovery and CJS/ESM identity.
The complete **244-test upstream 3.1.0 suite** passes on Node and Bun with five
explicit expectation changes: one redacted error, two explicit-extended-value
precedence cases, and two duplicate-name rejections. No parser tests are adapted
and none are skipped. [The conformance record](../../scripts/content-disposition-conformance/README.md)
includes the unchanged upstream control and the exact adaptations.

The Express archive gate installs 40 packed HTTP packages with npm and Bun,
runs local regressions and real Express/Functions Framework/Firebase callers,
compiles strict TypeScript 7 consumers and runs Express's full acceptance suite.
That suite includes downloads, attachments, ranges, HEAD and cookie calls.

```sh
node --test packages/vcontent-disposition/test/*.test.cjs
bun test packages/vcontent-disposition/test
npm ci --prefix scripts/content-disposition-conformance
node scripts/content-disposition-conformance/run.cjs --upstream
node scripts/content-disposition-conformance/run.cjs
bun scripts/content-disposition-conformance/run.cjs
node scripts/express-conformance/archives.cjs
```

## Performance

[Current isolated-process benchmarks](bench/README.md) compare 3.1.0 with this
implementation on Node 24 and Bun. They include raw samples, source hashes,
balanced process order and identical-source controls. Older mixed-process files
remain historical evidence; they do not describe this rewrite or establish its
performance. Utility timings do not establish application throughput changes.

## Installation and provenance

This runtime is finished but has not been published as a consumer release.
Use `npm pack ./packages/vcontent-disposition` to build a local archive. Tests,
fixtures, conformance dependencies and benchmarks are excluded from it.
[PROVENANCE.json](PROVENANCE.json) identifies the verified upstream artifacts,
test fixtures and independent runtime. Upstream MIT notices remain alongside
comparison fixtures and in the package license.
