# vjwt-decode

Independent, dependency-free JWT JSON decoding for browsers, Node 24 and Bun. Targets **jwt-decode 4.0.0** and preserves the default import used by the app's **3.1.2** caller.

```js
import jwtDecode, { InvalidTokenError } from 'vjwt-decode';
const { id } = jwtDecode(token);
// The current upstream-style import is also available:
// import { jwtDecode } from 'vjwt-decode';
```

`jwtDecode(token)` returns the payload; `{ header: true }` selects the header. `InvalidTokenError` distinguishes invalid input, missing segments, base64 and JSON failures. TypeScript generics describe caller-specific claims. Results are parsed afresh, without a mutable result cache.

This API decodes JSON; it does not authenticate a token, validate claims or check expiration. The audited app caller is the mock authentication API, which reads a mock-user ID after its own separate signature check. Production authentication is not being changed.

The implementation selects one segment and uses native base64 decoding. ASCII JSON needs no UTF-8 decoder. The first non-ASCII result initializes a shared `TextDecoder`, avoiding an intermediate percent-escaped string. Like upstream, invalid UTF-8 falls back to Latin-1 JSON; this preserves the existing decoder contract. A byte-order mark is not silently removed. JSON property names such as `__proto__` remain data.

The current error categories are retained; native error suffixes vary by runtime, and the older app version has less-specific wording. Current named ESM/CommonJS imports and the legacy default import are both supported. No upstream runtime is copied.

## VentiMath integration

Replace the mock handler’s default import with `import jwtDecode from 'vjwt-decode'`.
Keep the separate signature check before reading `id`. The
[isolated site trial](../../scripts/jwt-decode-conformance/README.md#site-trial)
verified the packed dependency with the app’s own service worker, synthetic
accounts and the existing token refresh flow.

In the [mock UUID lookup](bench/application/README.md), median decoding and
lookup time fell from 12.6 to 0.57 µs on Node and from 11.1 to 0.31 µs on Bun
against the site’s 3.1.2 dependency. This measures a small part of a development
request. It says nothing about production sign-in latency.

[Current API measurements](bench/results/README.md) · [Provenance](PROVENANCE.json)
