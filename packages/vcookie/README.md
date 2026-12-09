# vcookie

Independently implemented Cookie and Set-Cookie parsing and serialization.
The four modern functions target **cookie 2.0.2**; `parse` and `serialize` retain
Express's **0.7.2** calling convention and coercion behavior. Zero runtime
dependencies, Node 24 and Bun, named CommonJS/ESM exports and self-contained types.

```js
const cookie = require('vcookie');
cookie.parseCookie('sid=abc; theme=light%20blue');
// [Object: null prototype] { sid: 'abc', theme: 'light blue' }
cookie.stringifySetCookie({ name: 'sid', value: 'abc', path: '/', secure: true });
// sid=abc; Path=/; Secure
cookie.serialize('sid', 'a/b', { path: '/' }); // sid=a%2Fb; Path=/
```

The runtime in [cookies.cjs](cookies.cjs) is independently written. A shared
field scanner and attribute encoder keep the legacy and current contracts
explicit. Upstream implementations are test-only comparison fixtures.
This utility does not sign cookies, manage sessions or implement a browser jar.

## API and compatibility

| Function | Behavior |
| --- | --- |
| `parse(header, options?)` | Legacy request parser. Removes paired surrounding quotes, preserves the first occurrence, and falls back to the raw value if a custom decoder throws. |
| `serialize(name, value, options?)` | Legacy response serializer. Uses `encodeURIComponent`, the 0.7 character rules, and 0.7.2's attribute coercion: falsy attributes are omitted, flags are truthy checks, and `maxAge` is numerically coerced and floored. |
| `parseCookie(header, options?)` | Modern request parser. Preserves quotes. The first decoded value wins; `undefined` permits a later occurrence to retry. Custom decoder errors propagate. |
| `stringifyCookie(cookies, options?)` | Modern request serializer. Uses own enumerable keys, skipping values that are `undefined`. |
| `parseSetCookie(header, options?)` | Parses one response field. Recognizes case-insensitive attributes, ignores unknown or invalid attributes, and lets later valid attributes replace earlier ones. |
| `stringifySetCookie(cookie, options?)` | Modern response serializer. Takes `{ name, value?, ...attributes }`; missing or null values produce an empty value. |

Both request parsers return a fresh map with a **null prototype**. Names are
case-sensitive. They trim only spaces and tabs, retain malformed percent escapes,
preserve `+` literally, and skip bare tokens without an equals sign. Parsing is
intentionally permissive, matching upstream header recovery; it is not a header
validator. Pass multiple `Set-Cookie` fields separately, never comma-join them.

Parsing options accept `decode(value): string | undefined`. Serialization options
accept `encode(value): string`. The modern default encoder preserves the same
roundtrip-safe ASCII characters as 2.0.2 and uses `encodeURIComponent` otherwise;
the legacy default always uses `encodeURIComponent`. For example, modern APIs
retain `a/b`, while `serialize` emits `a%2Fb`. Modern name and raw-value character
rules are also broader, matching 2.0.2. Lone surrogates still throw `URIError`
during default encoding. A custom encoder's result is always validated.

Response attributes are `maxAge` (seconds), `domain`, `path`, `expires` (Date),
`httpOnly`, `secure`, `partitioned`, `priority` (`low`, `medium`, `high`) and
`sameSite` (`lax`, `strict`, `none`, or boolean). String enum values are
case-insensitive at runtime. `sameSite: true` means Strict; false omits it.
Attributes retain upstream's output order. This utility leaves cookie prefix,
SameSite/Secure, Partitioned/Secure and origin policy decisions to the caller.

The current serializer restricts expiration years to 1601–9999, matching 2.0.2;
legacy `serialize` retains the earlier Date range.

Intentional differences from the baselines:

- **Isolated maps.** 0.7.2 uses a normal object and loses an own `__proto__`
  cookie. 2.0.2 protects that name, but its results share a mutable custom
  prototype: changing it can affect later parses. VPM has no shared prototype.
- **One read per option.** A getter cannot provide one value for validation
  and a different value for output. The historical comparison fixtures demonstrate repeated field reads and
  a changing getter introducing an unchecked Path attribute. VPM captures
  attributes before validating and emitting them.
- **Genuine dates.** Expiration uses captured `Date.prototype` methods, accepts
  Dates from other realms, and rejects invalid or spoofed Dates. Overridden
  `valueOf`/`toUTCString` methods cannot supply unchecked expiration text.
- **Explicit types in the modern API.** Names, values, encoded results, and
  `stringifySetCookie` domains and paths must be strings; its flags must be
  booleans. Inputs/options must have the documented shape; arrays and
  nonfunction callbacks are rejected even on empty input. Options may be null or
  omitted. Custom decoders may return a string or undefined, not arbitrary
  objects. Legacy `serialize` keeps 0.7.2's attribute coercion, which Express
  applications rely on: a null, empty or false attribute is omitted, a truthy
  flag such as `secure: 1` is emitted, and a truthy domain or path is used as its
  string, still validated.
- **Exact ages.** Serialized ages must be safe integers; legacy ages are first
  coerced and floored as 0.7.2 does, so `'3600'` works. Infinities, NaN and
  unsafe numbers are rejected. Modern serialization rejects fractions and
  numeric strings. Parsing ignores unsafe/infinite ages instead of rounding them
  or returning Infinity.
- **Private error text.** Built-in validation errors do not interpolate cookie
  values or options. Exceptions deliberately thrown by custom callbacks retain
  their normal modern/legacy behavior; their messages remain the caller's.

These changes harden configuration handling; they do not establish an externally
exploitable vulnerability in upstream applications. The familiar legacy API
preserves Express output, including its option coercion. The
legacy adapters deliberately target 0.7.2 semantics, not the changed aliases in
1.1.1. Use the four modern function names for the current API.

## Verification

24 local tests cover all six APIs, generated headers, ASCII/Unicode boundaries,
malformed encodings, duplicate semantics, callback failures, prototype isolation,
getter substitution, cross-realm Dates, exact ages and CJS/ESM exports.
The complete **63,752-test cookie 2.0.2 suite** passes unchanged on Node and Bun,
including the Unicode corpus and 68 snapshots. Both upstream controls pass too.
[Conformance details](../../scripts/cookie-conformance/README.md) record the
verified source and the test-runner bridge; no assertions are removed or adapted.

Express's real cookie callers cover JSON, signed, Unicode and custom-encoded
values, age conversion, clearing, all attributes and invalid serialization.
The archive gate runs installed regressions and real callers on Node and Bun
with fresh/frozen npm and Bun installs plus strict TypeScript 7 consumers.
Cookie signing belongs to [vcookie-signature](../vcookie-signature), not this
package. Current shared coverage is in the [central record](../../IMPROVEMENTS.md#the-integration-gate).

```sh
node --test packages/vcookie/test/*.test.cjs
bun test packages/vcookie/test
npm ci --prefix scripts/cookie-conformance
node scripts/cookie-conformance/run.cjs --upstream
node scripts/cookie-conformance/run.cjs
bun scripts/cookie-conformance/run.cjs
node scripts/express-conformance/archives.cjs
```

## Performance

[Current isolated-process measurements](bench/README.md) compare legacy calls
with 0.7.2 and modern calls with 2.0.2, using four balanced process pairs and two
identical-source controls. Raw samples and source hashes are retained. Historical
mixed-process records describe the previous runtime only; neither set of utility
measurements establishes an application speedup.

## Installation and provenance

Finished runtime, not yet published as a consumer release. Build a local archive
with `npm pack ./packages/vcookie`. Public archives contain the runtime, types,
README, metadata, provenance and license; all fixtures and harnesses stay out.
[PROVENANCE.json](PROVENANCE.json) records exact upstream artifact integrities,
commits, fixture hashes and independent implementation status. MIT notices are
preserved for the comparison material.
