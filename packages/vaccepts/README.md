# vaccepts

**Independently implemented accepts 2.0.0.** Express-compatible content negotiation using **vnegotiator** and **vmime-types**.
Provides the familiar extension shortcuts and boolean/string/list return API
from accepts 2.0.0. Node 24+, CommonJS, native ESM default imports and
self-contained TypeScript declarations.

```js
const accepts = require('vaccepts');
const request = { headers: { accept: 'text/html;q=0.5, application/json' } };
accepts(request).types('html', 'json'); // 'json'
accepts(request).types(); // ['application/json', 'text/html']
```

## Improvements

- Uses vnegotiator's upstream-compatible weights, parameter specificity, exact
  parameter comparisons and stable duplicate ordering.
- Treats an empty Accept field as absent, as accepts does, so clients that send
  `Accept:` with no value still get the first valid offer.
- Validates offers even when Accept is absent. Unknown extensions, malformed
  media types and non-string entries cannot bypass matching. The first valid
  offer wins without ranking or normalizing the remaining offers.
- Keeps the public `headers` view and negotiation coherent when the caller
  replaces `request.headers`. Upstream held the original headers separately
  while its negotiator read the replacement, allowing contradictory results.
- Maps each normalized media type to its first original offer, preserving
  extension aliases and caller spelling through parallel normalized/original
  offer arrays. Exports and the method prototype are frozen.

## API and compatibility

`Accepts(request)` and `new Accepts(request)` both return an instance. The request
must have lowercase Node-style headers. Its public `.negotiator` is a
vnegotiator instance; `.headers` is a read-only view of that negotiator's current
request headers. Header contents and the request can still be changed by callers.

| Equivalent methods | Meaning |
| --- | --- |
| `type`, `types` | Media types or extensions such as `html` or `json` |
| `encoding`, `encodings` | Content codings such as `gzip`, `br`, `identity` |
| `charset`, `charsets` | Charset labels such as `utf-8` |
| `lang`, `langs`, `language`, `languages` | Language preferences |

Every method accepts either an array or variadic strings. With offers, it returns
the best matching original string or `false`. With no arguments or an empty
array, it returns an ordered array of acceptable header values. TypeScript
overloads distinguish no arguments, an empty tuple, a nonempty tuple and a
general array whose emptiness is unknown. Invalid request shapes throw;
non-string offers are skipped without coercion.

With no Accept header, the first valid offered type wins. For explicit media
types, names and parameters are processed by vnegotiator; extensions are mapped
through vmime-types. Multiple extensions mapping to one MIME type retain the
first original offer. Input arrays are not modified or cached.

All [vnegotiator compatibility boundaries](../vnegotiator#compatibility-boundaries)
apply, including parameter value case, first duplicate parameter, language
fallback, identity encoding and own-header handling. Invalid first offers,
header replacement and the read-only `.headers` property are additional
deliberate differences from accepts.
An application decides when a failed negotiation should produce HTTP 406.

The baseline is **accepts 2.0.0**, requested by Express 5 in the pinned fixture.
The comparison follows Express’s 2.0.0 dependency line rather than downgrading
to the separately tagged 1.x line. There are
two direct dependencies and four total external dependencies: vnegotiator,
vcontent-type, vmime-types and vmime-db.
Counts are unchanged from the tested upstream graph, and the entire tree uses VPM.

## Validation and performance

All 32 upstream tests pass unchanged on Node 24.22.1 and Bun 1.4.4. Eleven local
tests cover the Express-style APIs, quality weights, alias spelling, mutation,
invalid offers and 5,000 generated comparisons. The shared Express/Functions gate
passes 246 HTTP cases per runtime, including `req.accepts*()` and `res.format()`.
Fresh npm/Bun HTTP archives test the installed implementation, ESM/CJS identity
and TS7 declarations.

```sh
node --test packages/vaccepts/test/*.test.cjs
bun test packages/vaccepts/test
node scripts/accepts-conformance/run.cjs
node packages/vaccepts/bench/compare.cjs
bun packages/vaccepts/bench/compare.cjs
node scripts/express-conformance/archives.cjs
```

See [conformance](../../scripts/accepts-conformance) and the
[benchmark record](bench/README.md). Earlier mixed-process measurements are
superseded by the isolated-process record; no application speedup is claimed.

## Installation and provenance

Runtime code is independently written. The comparison target is
[accepts 2.0.0](https://github.com/jshttp/accepts/tree/e1c347ee7fa91a74f21484daefd805c0cdc4f949).
Attributed source fixtures, full upstream tests and benchmarks are excluded
from packed archives. [PROVENANCE.json](PROVENANCE.json) records the scope.

The package is built and verified but not yet released or adopted by Functions.
For local consumers, pack the complete VPM dependency closure and pin its archives
with dependency/override mappings; the HTTP archive gate demonstrates this.
