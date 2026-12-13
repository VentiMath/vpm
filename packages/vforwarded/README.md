# vforwarded

An independent implementation of `forwarded` 0.2.0 with correct HTTP whitespace handling,
single-read request fields, self-contained TypeScript declarations, and zero
runtime dependencies. Express uses it through `proxy-addr` for `req.ip`,
`req.ips`, and proxy-trust evaluation.

```js
const forwarded = require('vforwarded');
// Also: import forwarded from 'vforwarded';

forwarded({
  headers: { 'x-forwarded-for': '198.51.100.7,\t10.0.0.1' },
  socket: { remoteAddress: '127.0.0.1' },
});
// ['127.0.0.1', '10.0.0.1', '198.51.100.7']
```

## Contract and improvements

`forwarded(request)` returns a fresh, mutable array with the socket address first,
then nonempty `X-Forwarded-For` entries from right to left. Surrounding ASCII
spaces and tabs are removed. Empty entries are skipped. The request, headers,
and socket are never mutated, so frozen inputs work. There is no result cache.

- **Complete HTTP whitespace handling.** Upstream trims spaces but retains
  tabs, including tab-only entries. VPM handles both characters in HTTP optional
  whitespace, as defined by [RFC 9110 §5.6.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-5.6.3).
  Internal whitespace and other characters are retained.
- **One output array.** With one entry, a single comma check and a trim
  produce the final pair. For a longer chain the parser scans left to right,
  appending each nonempty token. It reverses just that portion in place,
  leaving the socket address at index zero.
- **Stable request reads.** The headers object, own header value, selected
  socket/connection, and remote address are each read at most once. Upstream
  reads a present `request.socket` twice, which can observe different values
  from an accessor. A present socket prevents reads of the legacy connection.
- **Explicit input checks.** Header values must be strings or undefined, and
  socket addresses must be strings or undefined. Invalid values throw TypeError
  without coercion. Inherited header properties cannot inject addresses.

This helper extracts a chain. It does **not** validate IP syntax, normalize
addresses, resolve names, remove duplicate addresses, or establish which proxies
to trust. Header entries are untrusted input. The caller must apply its trust
policy before treating an entry as a client address. Ports, quoted text, unknown
tokens, internal whitespace, and Unicode whitespace remain opaque. The separate
standard `Forwarded` header is not parsed.

The request must provide an object-valued `headers` and either `socket` or the
legacy `connection`. Only an **own, lowercase** `x-forwarded-for` field is used,
matching Node's incoming headers. `socket` takes precedence. Null or undefined
falls back to `connection`. A selected socket with an unavailable `remoteAddress`
contributes undefined at index zero, matching upstream's result. Types express
this as `[string | undefined, ...string[]]`.

Intentional differences from upstream are tab trimming, ignoring inherited
headers, single-read accessors, and rejecting malformed inputs that upstream
sometimes silently ignores (such as false, zero, null, or arrays used as the
header). Exceptions from getters and proxy traps propagate unchanged. The
exported function is frozen. Returned arrays remain mutable.

## Verification

The [test record](test/verification.json) covers the nine original upstream
cases on both implementations and 19 local cases on Node 24 and Bun. The local
suite checks 10,000 seeded headers and all 19,531 strings up to six characters
long made of two letters, a comma, a space and a tab. It also exercises changing
accessors, malformed request objects, long fields and chains of 4,096 entries.

A loopback Express test checks both `req.ip` and `req.ips` with proxy trust
enabled for selected networks and with proxy trust disabled. The [packed HTTP
checks](../../scripts/express-conformance/archives.cjs) resolve this package
through the installed `vexpress` → `vproxy-addr` dependency path.

```sh
node --test packages/vforwarded/test/*.test.cjs packages/vproxy-addr/test/*.test.cjs
bun test packages/vforwarded/test packages/vproxy-addr/test
node scripts/express-conformance/archives.cjs
```

[Benchmarks](bench/README.md) compare shared behavior in separate processes.
Headers with tabs are covered by correctness tests because the outputs differ.

## Distribution and provenance

This workspace package targets Node 24+ and Bun. It has no public release yet.
The in-house runtime has no dependencies. The original implementation and
test suite are retained as test controls. See [provenance](PROVENANCE.json)
and the [MIT notices](LICENSE).
