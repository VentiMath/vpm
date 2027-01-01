# vuuid

The browser entry generates UUID v4 IDs using Web Crypto. The server entry
also supports v1, v3, v5, parsing, validation and formatting on Node.js 24+
and Bun. Both ship their own declarations and have no runtime dependencies.

## Browser record IDs

```js
import { v4 as uuidv4 } from 'vuuid/v4';

const row = { ...data, id: data.id || uuidv4() };
```

This is the API used by the development mock tables. A supplied truthy ID
survives unchanged. The browser bundle contains no Node imports. Default
generation uses `randomUUID()` when available and otherwise fills 16 bytes
with `getRandomValues()`. If neither is available, the call throws.
The comparison with `uuid` 11.1.0 covers this entry only.

## Server and CLI

```js
const {v4, v5, parse, stringify} = require('vuuid');
const random = v4();
const stable = v5('example.test', v5.DNS);
stringify(parse(stable));
```

`NIL`, `validate()` and `version()` retain UUID 9's accepted versions (1–5 plus
NIL). All generators
accept an output `Uint8Array`/Buffer or growing ordinary array and an offset.
`v1` retains upstream clock sequencing and node/clock options. `v3` and `v5`
expose `DNS` and `URL` namespace constants. The CLI accepts
`vuuid v5 example.test DNS`, or `vuuid` for random v4.

## Changes and boundaries

- Default v4 uses the same implementation on the server and in the browser.
- Custom random input is copied before version/variant bits are set, including
  frozen arrays and shared RNG buffers. Upstream mutates the supplied bytes.
- Byte arrays must contain integer bytes, offsets must be nonnegative integers,
  and fixed-size output buffers must have sufficient capacity before writing.
  Arbitrary array-like objects and wider typed arrays are deliberately rejected.
- Explicit v1 time, sub-millisecond count, clock sequence and node bytes are
  checked before updating generator state. The last representable millisecond ends
  at tick 6975. Later ticks throw instead of wrapping the 60-bit timestamp.
- Validation rejects trailing line terminators that an end-anchored regular
  expression can otherwise accept.
- v3/v5 hash the namespace and native UTF-8 name incrementally, avoiding the
  intermediate escaped string and concatenated byte array. Lone surrogates use
  UTF-8 replacement characters, whereas upstream throws `URIError`.

The root package uses Node crypto for deterministic v3/v5 name hashing.
Use the v4 subpath in browser applications. A v1 ID exposes its timestamp.

## Evidence

The [site trial and archive checks](../../scripts/uuid-conformance/README.md)
cover mock-table IDs, browser randomness, imports and TypeScript.
On Node and Bun, 14 focused tests and 45 [upstream server tests](../../scripts/google-http-conformance/uuid.cjs)
pass. Four private hash-helper tests are excluded. Public v3/v5 vectors
exercise the native hashing implementation.

The [application benchmark](bench/application/README.md) compares the row
helper above with UUID 11.1.0 in separate processes. Creating one row took
217 ns versus 176 ns upstream on Node and 65 ns versus 78 ns on Bun.
Neither difference was consistent across the paired runs. This measures the helper
alone, excluding browser startup, service worker dispatch and storage.

The [server benchmark](bench/results/README.md) compares the root API with
UUID 9.0.1 separately. Explicit v1 fields and custom random bytes cost more
to check and copy. See the individual comparisons for the other operations.
