# vnegotiator

**Independently implemented negotiator 1.1.0.** HTTP content negotiation with upstream-compatible quality values, deterministic
ties and one parse per offered value. A callable/new-able counterpart to negotiator
1.1.0, with its four header families and legacy method aliases. Node 24+,
CommonJS, native ESM default/named imports and self-contained TypeScript types.

```js
const Negotiator = require('vnegotiator');
const request = { headers: { accept: 'text/html;q=0.5, application/json' } };
const n = Negotiator(request); // new Negotiator(request) also works
n.mediaType(['text/html', 'application/json']); // 'application/json'
n.mediaTypes(['text/html', 'application/json']); // ['application/json', 'text/html']
```

## Improvements

- Quality values are read exactly as negotiator reads them: an absent or empty
  `q` is 1, otherwise `parseFloat`. Real clients send weights outside
  [RFC 9110's grammar](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.4.2),
  such as Java `HttpURLConnection`'s default `*; q=.2`; stricter parsing turned
  those into 406 responses. A non-numeric weight is excluded, as upstream
  excludes it. Language, charset and encoding entries accept any nonempty value
  (for example `en_US`), and `*/subtype` media ranges are honored.
- Media ranges with more matching parameters take precedence over less
  specific ones. An explicit zero on the more specific range remains an
  exclusion even if a less specific range has a higher weight.
- Media parameter values are compared exactly, except for case-insensitive
  charset labels. A profile value of `*` is literal, not a parameter wildcard.
  Upstream lowercased all parameter values and treated `*` as matching any value.
- Equally specific, equally weighted duplicate entries retain their first
  header position. Upstream's later duplicate could change the winner.
- Each offered media type or language is parsed/validated once per call, then
  compared with all accepted ranges. Result mapping uses stored offer indexes
  and values instead of repeatedly searching the original result array.
- Absent headers avoid synthetic wildcard parsing for offered values. Bare
  offered charset, encoding and language names skip the parameter parser.
- Own header fields and string arrays are supported. Names are validated before
  Unicode folding; exports and the method prototype are frozen. Results and
  request references remain mutable, with no stale cross-call caches.

## API

`Negotiator(request)` and `new Negotiator(request)` create an instance holding
the public, replaceable `request` property. Requests must have a headers object
with lowercase Node-style field names. Only own fields are read. A string array
is joined as an HTTP list; invalid supplied values behave as an empty field.
Invalid request shapes throw `TypeError`.

| Singular: best value or `undefined` | Plural: ordered array | Header |
| --- | --- | --- |
| `mediaType(available?)` | `mediaTypes(available?)` | `accept` |
| `charset(available?)` | `charsets(available?)` | `accept-charset` |
| `encoding(available?, options?)` | `encodings(available?, options?)` | `accept-encoding` |
| `language(available?)` | `languages(available?)` | `accept-language` |

Omit `available`, or pass `null`, to list acceptable header values; an empty
available array produces an empty result. Non-array offered lists throw.
Malformed or non-string offers are skipped without coercion. Matching returns
the original offered strings. Listing preserves header name spelling and
removes parameters. None of these methods mutate caller arrays.

Encoding options accept `{ preferred: ['br', 'gzip'] }` to break equal-quality
ties using case-insensitive server preferences. Otherwise ties use specificity,
parameter count, header order and offer order. All eight `preferredCharset(s)`,
`preferredEncoding(s)`, `preferredLanguage(s)` and `preferredMediaType(s)` aliases
are retained. The CommonJS `.Negotiator` property and ESM named `Negotiator`
export refer to the same constructor.

## Compatibility boundaries

The target is the installed **negotiator 1.1.0**, using **vcontent-type** as its
only runtime dependency. This preserves upstream's public root API; internal
`lib/` paths are not exported.

Absent Accept, Accept-Charset and Accept-Language fields permit any offered
value. Explicitly empty fields permit none; vaccepts, like accepts, treats an
empty Accept field as absent before reaching this package. Absent/empty Accept-Encoding retains
upstream's conservative identity-only behavior; explicit identity and wildcard
exclusions and upstream's implicit identity weight are preserved. This package
does not choose compression implementations or send HTTP responses.

Language matching deliberately retains upstream's base/regional fallback and
priorities. It is not a complete RFC 4647 language lookup implementation.
Parameters use vcontent-type's tolerant parser: quoted numeric weights remain
accepted, the first duplicate parameter wins, and other malformed parameter
syntax retains that parser's behavior. Parameter values
other than `charset` use exact comparison; media types requiring some other
case-insensitive parameter semantics may need caller normalization.

Parameter comparisons, media name validation, tie handling, frozen exports and
own-header rules are intentional compatibility differences. Quality parsing,
language/charset/encoding entries and media wildcards match upstream.

## Validation and performance

```sh
node --test packages/vnegotiator/test/*.test.cjs
bun test packages/vnegotiator/test
node packages/vnegotiator/bench/compare.cjs
bun packages/vnegotiator/bench/compare.cjs
node scripts/integration.cjs
bun scripts/integration.cjs
node scripts/check-media-archives.cjs
```

All 253 active upstream tests pass unchanged on Node 24.22.1 and Bun 1.4.4
(the suite also carries three upstream skips). Fifteen local tests cover strict
validation, quoted parameters, specificity, zero exclusions, aliases, mutable
requests and 22,000 generated cases. Singular selection resolves the winner in
one pass; plural selection orders the complete result. Offers are parsed once.

The Express/Functions integration gate passes 246 HTTP cases per runtime;
fresh npm/Bun HTTP archives also run the package tests and TS7 consumers.
See [conformance](../../scripts/negotiator-conformance) and the
[benchmark record](bench/README.md) for exact sources, controls and results.
Earlier mixed-process numbers are superseded by the isolated-process record.

## Installation and provenance

Available from the repository; no public registry release is claimed. Run
`bun pm pack --ignore-scripts` inside this package and `vcontent-type`, then
install both archives together. Bun consumers also need matching local archive
`file:` mappings in `overrides` so unpublished transitive names are not looked
up in the public registry. The shared archive gate demonstrates this setup.

Runtime code is independently written in `index.js` and `preferences.cjs`.
The behavioral target is
[negotiator 1.1.0](https://github.com/jshttp/negotiator/tree/14b0a7b88e7e7bb1cae38681195951bff29ca2fd).
Attributed upstream runtime and the complete source-test archive are comparison
fixtures only. Neither ships in the package. [PROVENANCE.json](PROVENANCE.json)
records the implementation status; publication and app adoption remain separate.
