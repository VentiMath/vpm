# vtype-is

Independently implemented Content-Type matching, targeting **type-is 3.0.0**.
Compile a reusable matcher for exact media types, wildcards, structured suffixes
and parameters. Node 24+, Bun, CommonJS and native ESM; self-contained declarations.

```js
const { TypeIs } = require('vtype-is');
const json = new TypeIs(['json', '+json']);
json.is('application/json; charset=utf-8'); // 'json'
json.is('application/problem+json');       // '+json'
json.request({ headers: { 'content-length': '1', 'content-type': 'application/json' } });
// 'json'

const utf8 = new TypeIs(['text/*; charset=utf-8']);
utf8.is('text/plain; charset=UTF-8'); // 'text/*; charset=utf-8'
```

## Current API

- `new TypeIs(types, options?)` compiles the supplied string array. Matching returns
  the first original configured string or `undefined`; an empty array never matches.
- `.is(header)` reads a Content-Type string. If no pattern tests parameters,
  parameter syntax is ignored. Otherwise parameters are parsed by `vcontent-type`.
- `.request(request)` requires an own lowercase body-indicator header and uses
  the first Content-Type value when the field is an array. No indicator or matching
  type returns `undefined`.
- `.contentType({ type, parameters })` matches an already parsed value.
- `normalize(type, { lookup }?)` expands shortcuts and structured suffixes.
  `DEFAULT_LOOKUP` recognizes `json`, `urlencoded` and `multipart`; other names
  pass through. A custom lookup can return a string, an array of alternatives or
  `undefined`. The current API does not look up arbitrary filename extensions.
- `match(expected)` compiles a predicate for bare media names; it does not parse
  header whitespace or parameters.
- `parameterValue(name, value)` normalizes expected and actual parameter values.
  The default lowercases `charset` only; other parameter values are case-sensitive.
- `hasBody(request)` recognizes a defined own Transfer-Encoding or a decimal
  Content-Length string, including `"0"`. This indicates framing, not available
  bytes; duplicate-header and wire-framing validation belongs to the HTTP server.

The current entry loads only `vcontent-type`. The installed dependency graph also
contains `vmedia-typer`, `vmime-types` and `vmime-db` for the legacy entry; they are
not loaded by the current matcher. Exports are frozen. Compilation snapshots the
patterns and lookup results; it uses no global header/result cache.

## Changes from type-is 3.0.0

- Media names and compiled patterns match case-insensitively. The original media
  span is checked before Unicode folding can turn a Kelvin sign into ASCII `k`.
- `.contentType()` requires own parameter values: an inherited `charset` cannot
  satisfy a charset constraint. A regression compares this with the upstream result.
- Only own lowercase Node-style headers count. Content-Length must be a decimal
  string, rejecting hex, exponents, negative lengths and non-string coercion.
- Argument/callback validation has explicit errors without echoing input values.

All 311 current upstream tests pass without adaptations or skips. These additional
validation rules intentionally differ for malformed or synthetic inputs, rather
than claiming those cases are covered by upstream's suite.

## Express and body-parser compatibility

Those callers use the older callable contract, explicitly exported at
`vtype-is/legacy`. VPM Express and body-parser import that entry.

```js
const typeis = require('vtype-is/legacy');
typeis.is('Application/Problem+JSON; charset=utf-8', ['+json']);
// 'application/problem+json'
typeis.is('text/html', ['TEXT/HTML']); // 'TEXT/HTML'
```

The independently written adapter preserves the 2.1.0 request function, `.is`,
`.normalize`, `.match` and `.hasBody`. Request calls return `null` without a body
indicator, `false` for a nonmatching type, or a string. Exact matches return the
caller key; wildcard and suffix matches return the normalized actual name.
Omitted/empty arrays return the actual media name. Array/variadic patterns and the
older `.is({ headers }, types)` overload remain supported. Filename extensions use
`vmime-types`. Invalid non-string patterns are skipped. Legacy bare names use
`vmedia-typer`'s grammar and length bounds. Existing VPM validation and own-header
rules remain intact; mutable caller arrays/headers are read afresh on every call.

## Validation and performance

```sh
node --test packages/vtype-is/test/*.test.cjs
bun test packages/vtype-is/test
npm --prefix scripts/type-is-conformance ci --ignore-scripts
node scripts/type-is-conformance/run.cjs
bun scripts/type-is-conformance/run.cjs
node packages/vtype-is/bench/compare.cjs
bun packages/vtype-is/bench/compare.cjs
node packages/vtype-is/bench/compare.cjs --legacy
bun packages/vtype-is/bench/compare.cjs --legacy
node scripts/express-conformance/archives.cjs
```

Twenty-one focused tests include 40,000 generated current/legacy comparisons,
parameter callbacks, inherited values, header mutation, CJS/ESM identity and
proof that the current entry does not load the MIME database. Type consumers
include real Node HTTP/HTTP2 request shapes. [Upstream acceptance](../../scripts/type-is-conformance)
and the shared HTTP archive gate exercise the actual Express/Functions callers.

December 7 measurements on Apple M1 Pro, Node 24.22.1 and Bun 1.4.4: four isolated
process pairs with balanced order and two identical-upstream controls. Median
nanoseconds per operation; upstream → VPM. Current baseline is type-is 3.0.0.

| Case | Node | Bun |
| --- | ---: | ---: |
| exact | 50 → 109 | 129 → 90 |
| wildcard | 46 → 91 | 114 → 107 |
| suffix | 115 → 179 | 386 → 258 |
| parameters | 295 → 501 | 327 → 449 |
| unmatched | 45 → 104 | 92 → 60 |
| invalid | 45 → 83 | 102 → 69 |
| compile | 338 → 667 | 483 → 574 |
| compiled bare match | 17 → 70 | 21 → 74 |
| request | 31 → 131 | 141 → 80 |

Bun's exact, wildcard, suffix, unmatched, invalid and request cases improve;
parameter matching and compilation are slower. Every measured current case is
slower on Node, including request matching (31 → 131 ns). Bare predicate matching
also remains slower on both runtimes. Input validation, own-property reads and
matching dispatch have costs; the isolated runs establish differences, not a
causal breakdown or an application throughput claim.

The separate legacy baseline is type-is 2.1.0:

| Case | Node | Bun |
| --- | ---: | ---: |
| legacy extension | 565 → 595 | 558 → 646 |
| legacy suffix | 267 → 387 | 363 → 458 |
| legacy wildcard | 153 → 226 | 122 → 186 |

Node's extension difference is within identical-code control variation; no speed
change is established there. Other legacy cases are slower beyond that variation.
[Raw reports](bench/results) retain all pairs, controls and source hashes. Earlier
shared-process results are preserved as [history](bench/HISTORY.md), not current
claims. [Verification record](../../scripts/type-is-conformance/verification.json).

## Packaging and provenance

This source is not a published consumer release. Pack the VPM dependency closure
and install the resulting archives together; the automated archive gates verify
npm/Bun fresh and frozen installs without workspace symlinks. Unpublished version
requests need explicit archive mappings, including Bun overrides.

Runtime and declarations were written independently against the current contract,
with a separate legacy adapter. [Provenance](PROVENANCE.json) pins the target and
scope. The hash-checked original source archive supplies the full current suite;
unchanged upstream npm packages serve only as test/benchmark controls. The earlier
MIT-licensed 2.1.0 source and license remain under `test/fixtures` for legacy
comparisons. No upstream implementation, tests or benchmark fixture ships in the
nine-file package archive.
