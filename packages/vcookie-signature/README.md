# vcookie-signature

An independent implementation of `cookie-signature` 1.2.2. Signs and verifies cookie
values with native HMAC-SHA256, preserving existing signatures and the familiar
`sign` / `unsign` API. Zero external runtime dependencies, CommonJS and native
ESM imports, and self-contained TypeScript declarations.

```js
const { sign, unsign } = require('vcookie-signature');
// Also: import { sign, unsign } from 'vcookie-signature';

const signed = sign('session-value', 'example-key');
unsign(signed, 'example-key'); // 'session-value'
unsign(signed, 'different-key'); // false
```

The output is `value.signature`: standard base64 HMAC-SHA256 without its final
padding character. Dots inside the value are preserved. Verification returns the
original string, including `''` for a valid empty value, or `false` for a mismatch.
This utility authenticates a value; it does not encrypt it, add cookie attributes,
or implement sessions. Express adds its own `s:` prefix outside this API.

## What changes

- Verification compares only the **32-byte binary digest** with native
  `crypto.timingSafeEqual`. Upstream reconstructs and UTF-8 encodes two copies
  of the entire `value.signature` for comparison. Payload hashing remains
  proportional to payload size; comparison buffers no longer are.
- Missing delimiters, wrong lengths, noncanonical padding bits and invalid characters
  reject before hashing the payload. Invalid argument/key configuration still
  throws even when the signed input is malformed.
- Before base64 decoding, a fixed-length check enforces the standard alphabet
  and the two zero padding bits in the last character. The decoder alone would
  accept whitespace and URL-safe aliases. Unicode input cannot be silently
  truncated to matching bytes.
- Signing removes SHA-256's known single padding character with `slice`, avoiding
  a general-purpose regular-expression replacement.
- The exports are frozen, so replacing the public `sign` property cannot change
  verification behavior. Declaration files describe the false-or-string result
  and native key shapes without requiring separate Node or DOM type packages.

The cryptographic algorithm and valid wire format are unchanged. Upstream already
uses timing-safe comparison; VPM retains that property for the signature bytes,
not a promise that the entire function takes constant time. Public format checks,
key setup and hashing take different amounts of time for different inputs.
No stronger cryptographic security claim is made.

## Arguments and keys

Both functions require a primitive string value and a non-null secret. Native
crypto validates secrets: strings, Buffer/typed-array/DataView byte views,
ArrayBuffer/SharedArrayBuffer, secret KeyObjects and supported CryptoKeys.
Typed-array offsets and lengths are honored. Asymmetric KeyObjects and arbitrary
records throw. Empty values and empty keys retain upstream behavior; key policy
belongs to the caller.

Genuine CryptoKeys are converted through `KeyObject.from` instead of passed
directly to the deprecated `createHmac` overload. Non-extractable CryptoKey
conversion follows the host runtime's policy; Node 24.22.1 and Bun 1.4.4 currently
accept it with a deprecation warning. String, byte and KeyObject inputs avoid
that path. Keys and results are not cached. TypeScript key interfaces are
structural descriptions; native crypto remains responsible for authenticity.

## Verification

The five [upstream cases](test/fixtures/upstream-tests.txt) run against both
the original package and VPM. A test-only adapter supplies the original Mocha
and should assertions in a separate realm. Fourteen additional tests check an
[RFC 4231 vector](https://www.rfc-editor.org/rfc/rfc4231.html#section-4.2),
1,000 generated cases, every signature position and final character, mutable
keys, byte offsets, malformed input, native key types and CJS/ESM identity.
Instrumentation checks that both matches and mismatches compare exactly 32
bytes even for a 100,000-character payload.

The HTTP archive tests run these cases through npm and Bun installations.
The shared integration suite compares actual Express signed Set-Cookie output
with the pinned upstream signer.

```sh
node --test packages/vcookie-signature/test/*.test.cjs
bun test packages/vcookie-signature/test/*.test.cjs
```

[Benchmark results and controls](bench/README.md) cover signing, verification
and rejection. See the [verification record](test/verification.json).

## Distribution and provenance

The package is available in the workspace and as a local archive via
`bun pm pack --ignore-scripts`. A combined HTTP release is pending.
The independent runtime uses only platform modules. [Provenance](PROVENANCE.json)
records the upstream package, source revision and fixture hashes. The original
source and test suite are comparison fixtures excluded from the archive.
MIT license and attribution are retained in [LICENSE](LICENSE).
