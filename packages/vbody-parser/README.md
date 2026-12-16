# vbody-parser

JSON, URL-encoded form, text and raw-body middleware for Node.js HTTP servers and
Express-style applications. Requires Node.js 24+ or Bun. CommonJS, native ESM
default/named imports, and self-contained TypeScript declarations are included.

```js
const bodyParser = require('vbody-parser');

app.use(bodyParser.json({ limit: '100kb' }));
app.use(bodyParser.urlencoded({ extended: true, parameterLimit: 1000, depth: 32 }));
```

The four factories are also available as `vbody-parser/json`, `/raw`, `/text`,
and `/urlencoded`. Calling the old generic `bodyParser()` factory throws.
This package is available in the VPM workspace and through archives, not the
npm registry. Pack it and its VPM dependencies with `bun pm pack`, then install
the archives together with npm or Bun.

## API

Each factory returns `(request, response, next) => void` middleware. A matching
body is read once, parsed into `request.body`, and followed by `next()`.
Errors go to `next(error)`. Requests with no body framing, an unmatched media
type, or an already-finished body are skipped; an existing body is preserved.

| Factory | Default media type | Result |
| --- | --- | --- |
| `json(options)` | `application/json` | Parsed JSON; empty body becomes `{}`. |
| `urlencoded(options)` | `application/x-www-form-urlencoded` | Form fields; empty body becomes `{}`. |
| `text(options)` | `text/plain` | Decoded string. |
| `raw(options)` | `application/octet-stream` | Buffer, with no charset decoding. |

Common options:

- `limit`: nonnegative byte count or a complete `vbytes` size string.
  Omission or `null` means **100 KiB**, including for compressed requests.
  The limit counts inflated bytes before charset decoding. `Infinity` (or any
  count above `Number.MAX_SAFE_INTEGER`) means no limit; a fractional count is
  floored. NaN, negative counts and malformed strings such as `'100kbjunk'` fail
  at construction. Upstream also rejects NaN and empty strings, but accepts
  negative bounds and partially parses strings such as `'100kbjunk'` and `'1e3'`.
- `type`: a media type, extension such as `'json'`, wildcard such as `'text/*'`
  or `'+json'`, array of these, or synchronous request predicate. A falsy value
  uses the parser's default type. String patterns are case-insensitive and
  arrays are copied at construction, including empty lists and lists containing
  unknown extensions or invalid patterns. As in body-parser, an empty array accepts
  any request with a valid Content-Type and an unknown extension matches nothing.
- `inflate`: enabled unless exactly `false`. Supports gzip, deflate and Brotli, plus
  Zstandard when the runtime provides `createZstdDecompress`. With `false`,
  compressed bodies are rejected. Stacked content encodings are unsupported.
- `verify(req, res, buffer, encoding)`: optional synchronous verification hook
  after inflation and before charset decoding/parsing. The Buffer contains the
  inflated original bytes; encoding is the chosen charset, or `null` for raw.
  Throw to reject. A falsy value disables verification; other non-functions
  fail at construction.
- `defaultCharset`: charset name, default `'utf-8'` (also for falsy values). Used
  when the Content-Type has no charset; ignored by raw. A charset the parser
  cannot decode fails at construction, since every request without a charset
  parameter would otherwise be rejected with 415. Text supports the
  `viconv-lite` codec catalog; JSON accepts supported `utf-*` names; forms accept
  only `'utf-8'` and `'iso-8859-1'`. Configured names are case-insensitive,
  including form defaults that upstream rejects when capitalized.

JSON also accepts `strict` (enabled unless exactly `false`, allowing only
objects and arrays) and a native `JSON.parse` `reviver` function; a non-function
reviver is ignored, as `JSON.parse` ignores it. `strict: false` permits scalar
JSON values.

Forms also accept:

- `extended`: truthy to enable nested object/array fields; default `false`.
- `parameterLimit`: number or numeric string of at least 1, or Infinity;
  default 1000. Fractions are floored. Values from 2 ** 31 upward keep their
  meaning instead of wrapping through body-parser's 32-bit conversion.
- `depth`: number of at least 0, or Infinity, default 32. As in body-parser it is
  checked only when `extended` is enabled; nesting depth is zero otherwise.
  Non-numeric values take `vqs`'s default of 5 and fractions round up, as qs does.
- `charsetSentinel` and `interpretNumericEntities`: enabled only when exactly
  `true`; retain the `vqs` UTF-8 sentinel and Latin-1 numeric-entity behavior.

These callbacks are synchronous; returned Promises are not awaited. Options
are validated and snapshotted at factory construction. Application timeouts,
schema validation and handling of parsed data remain the caller's responsibility.
Multipart parsing is outside this API. Keep finite form bounds for untrusted
input; Infinity does not remove JavaScript memory or recursion limits.

## Errors and stream ownership

Errors carry `status`, `statusCode`, `expose`, and relevant metadata. Common
`type` values include `entity.parse.failed` (400), `entity.verify.failed` (403),
`entity.too.large` (413), `parameters.too.many` (413),
`querystring.parse.rangeError` (400), `charset.unsupported` (415),
`encoding.unsupported` (415), and `request.aborted` (400).
Byte-count and stream-state failures come from [vraw-body](../vraw-body).

Errors thrown by predicates, verifiers and parsers are wrapped, with the
original thrown value retained as `cause`. Valid custom HTTP statuses and
error types survive; frozen errors and primitive throws are supported.
The middleware does not mutate the original error. Parse/verify failures also
include the decoded text or verification Buffer as `body`.
On Node 24 and Bun, the original stack is
resolved and cached on first access to the wrapper's `stack`. This avoids
unnecessary or repeated formatting while retaining the
original trace, writable stack overrides, and a
captured wrapper trace when the original stack is not a string. Error logging
that reads `stack` still performs the necessary formatting. Changes to the
original stack before its first read are visible; later changes do not alter the
cached wrapper stack.
Additional enumerable data fields are copied without invoking their getters.

Compressed reads observe abort/error/premature-close events on the original
request and stop the owned decoder. Readers attach before piping begins, and
completion detaches the middleware's listeners and its specific decoder pipe.
Read failures drain an open request before forwarding the error; aborted or
destroyed requests settle immediately. Unsupported charset/encoding failures
occur before reading and leave disposition of the unread request to the caller.
The middleware does not destroy the application-owned request socket.

## Compatibility and improvements

This independent runtime targets **body-parser 2.4.0** in the Express 5.3.0 /
Functions Framework 5.0.2 consumer fixture.

- Form parameter limits no longer wrap through a signed 32-bit conversion.
  For example, `parameterLimit: 2 ** 32` correctly retains `a=1&b=2`.
- Numeric strings, truthy flags, falsy defaults and infinite bounds follow
  body-parser's option coercions. Negative or partially parsed limits and
  default charsets the parser cannot decode fail at construction. Later
  option/array mutation cannot alter a parser.
- An interrupted compressed request cannot leave the decoder waiting for input
  from a request that has already closed.
- Callback failures retain their original error and metadata as described above.
  Legacy error-object identity and exact stack/message normalization are not
  preserved. Strict JSON scalar rejection now has the explicit message
  `JSON body must be an object or array`, without allocating a placeholder body.
- Every external runtime dependency is a VPM counterpart. Direct dependency
  count remains nine; the complete external tree contains fifteen packages.
- Only the four documented parser subpaths are exported; upstream's internal
  `lib/*` wildcard is intentionally excluded.

Direct dependencies are `vbytes`, `vcontent-type`, `vdebug`, `vhttp-errors`,
`viconv-lite`, `von-finished`, `vqs`, `vraw-body` and `vtype-is`. Their remaining
dependencies are `vms`, `vstatuses`, `vee-first`, `vmedia-typer`, `vmime-types`
and `vmime-db`. These improvements do not establish production performance
gains or the existence of an upstream security vulnerability.

## Verification and measurements

The [construction comparison](../../scripts/check-body-options.cjs) runs against
the full, locked body-parser 2.4.0 dependency tree on Node 24 and Bun in CI.
It covers 1,632 single-option configurations (34 values across 12 options and
four factories), plus 34 form-depth cases with `extended: true`. Of these 1,666
cases, 1,600 match upstream. The 66 explicit differences are 65 early rejections
of unusable limits/charsets and one accepted uppercase form charset. New or
disappearing differences fail the gate. This measures factory acceptance;
request behavior and option snapshots have separate middleware tests.

Run these checks from the repository root.

```sh
node --test packages/vbody-parser/test/*.test.cjs
bun test packages/vbody-parser/test/body.test.cjs
npm run typecheck
npm --prefix scripts/consumers ci --ignore-scripts
node scripts/integration-offline.cjs
bun scripts/integration-offline.cjs
node scripts/check-media-archives.cjs
node packages/vbody-parser/bench/compare.cjs
bun packages/vbody-parser/bench/compare.cjs
```

Focused tests cover all four parsers, option snapshots, form bounds, compressed
byte limits, charsets, frozen/primitive callback errors, real client disconnects,
listener cleanup and exports. Differential middleware tests use immutable,
hash-checked upstream source with VPM primitives to isolate middleware behavior.
The HTTP benchmark instead uses the **complete stock dependency tree** from
the locked consumer fixture. The shared [integration gate](../../IMPROVEMENTS.md#the-integration-gate)
substitutes this package into real Express and Functions Framework callers.
Archive checks install with both package managers, exercise CJS/ESM on both
runtimes, and compile TypeScript consumers without ambient Node, Undici or DOM types.

The [test record](test/verification.json) reports 273 of 277 active upstream
checks passing unchanged, with four more pending in the original suite. The
four differences check scalar JSON error messages or stacks. Strict mode keeps
the 400 response and `entity.parse.failed` type. The error's `body` still
contains the input, so avoid logging that field.

The [HTTP measurements](bench/README.md) compare nine workloads in isolated
processes. Older results in `bench/` describe the earlier implementation.

## Provenance and license

[PROVENANCE.json](PROVENANCE.json) identifies the MIT-licensed upstream test
control, its source hashes and the original suite. The installed JavaScript
is independently implemented. Original notices are preserved in
[LICENSE](LICENSE). Tests, fixtures and benchmarks stay out of the archives.
