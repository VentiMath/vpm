# vcrypto-js

Independent **CryptoJS 4.2.0 application contract**: synchronous SHA-256, HMAC-SHA256, and UTF-8/Base64/Hex encoders. No runtime dependencies.

```js
import SHA256 from 'vcrypto-js/sha256';
const version = SHA256(JSON.stringify(problemIds)).toString();
```

VentiMath's contest attempt adapters use SHA-256 to name long paper versions synchronously. Its mock authentication API uses HMAC-SHA256 and the encoders. The existing call sites and saved identifiers retain their byte-for-byte output. This package does not implement CryptoJS's other hashes, encryption, cipher modes, password derivation, streaming builders or inheritance framework.

Node and Bun package exports use native `node:crypto`. Browser exports use the independent FIPS 180-4 SHA-256 implementation and standard HMAC inner/outer-pad construction. Fixed vectors, CryptoJS controls, native Node crypto and browser Web Crypto verify results. The synchronous browser contract requires a synchronous implementation; native Web Crypto is asynchronous. No claim of certification or a new production-authentication mechanism is made.

Strings reject malformed UTF-16 rather than replacing it. UTF-8 decoding is fatal and preserves BOM characters. Native Base64 validation and strict even-length hexadecimal parsing reject invalid encodings that upstream may silently interpret as different bytes. Byte arrays and valid partial `WordArray` inputs are supported. Hashing/signing never mutate caller buffers; `clone`, `concat` and `clamp` provide the declared small WordArray surface. Typed-array views respect their selected bytes.

## Frontend integration

Use the same subpaths under `vcrypto-js` for the two contest readers and mock API. Remove `crypto-js` and `@types/crypto-js` together once the imports are migrated. The CommonJS subpaths return the callable or encoder directly. The ESM subpaths have default exports. There is no global `CryptoJS` namespace.

Replace the mock encoder’s ambient `CryptoJS.lib.WordArray` annotation with an imported `WordArray`. Keep the text and the binary result in separate bindings so no TypeScript suppression is necessary.

```ts
import type { WordArray } from 'vcrypto-js'
import Base64 from 'vcrypto-js/enc-base64'
import HmacSHA256 from 'vcrypto-js/hmac-sha256'
import Utf8 from 'vcrypto-js/enc-utf8'

function encode(bytes: WordArray) {
  return Base64.stringify(bytes).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '_')
}

const body = encode(Utf8.parse(JSON.stringify({ id: 'fixture' })))
const signature = encode(HmacSHA256(body, 'fixture-only'))
```

[Conformance](../../scripts/crypto-js-conformance/README.md) includes the unchanged contest version functions read-only, standard and generated vectors, Chrome, declarations and clean packed installs. [Measurements](bench/results/README.md) cover consumed digest/encoding results. [Provenance](PROVENANCE.json) records the independent standard-based implementation. Source completion is separate from release/adoption.
