# vraw-body

Read a Node.js byte stream into a Buffer or decoded string, validate its byte
length and limit, and reliably settle the read on completion or failure.
Requires Node.js 24+ or Bun. CommonJS and native ESM default imports are supported.

```js
const getRawBody = require('vraw-body');

const body = await getRawBody(request, {
  length: request.headers['content-length'],
  limit: '100kb',
  encoding: 'utf8',
});
```

This package is available in the VPM workspace and through package archives.
It is not published to the npm registry. Pack this package and its VPM dependencies
with `bun pm pack`; install their archives together using npm or Bun.

## API

`getRawBody(stream, [options], [callback])` returns a Promise when no callback is
provided. The callback receives `(null, body)` on success or `(error, undefined)`
on failure. Callback delivery preserves the async context of registration.
Initialization errors are delivered asynchronously; malformed arguments and
options throw synchronously in both APIs, before reading or attaching listeners.

- `length`: expected bytes, as a nonnegative safe integer or a string of ASCII
  decimal digits. Omit or use `null` when unknown. Leading zeroes are accepted.
- `limit`: nonnegative bytes, or a complete size string accepted by `vbytes`,
  such as `'100kb'` or `'1.5mb'`. Omit, use `null`, or use `Infinity` (or any
  number beyond the safe integer range) for no limit. A fractional numeric limit
  uses its integer part, which is how raw-body's comparison behaves.
- `encoding`: a `viconv-lite` encoding name; `true` means UTF-8. Omission, `null`
  or `false` returns a Buffer. A string or `true` can replace the options object.

Limits and lengths always count input bytes, including when returning a string.
The caller controls the read timeout and should set a suitable limit for untrusted
bodies. Binary input is copied as it arrives. A producer can reuse a view after the
data listener returns. Allocation starts with the first nonempty chunk and a
length hint capped at 64 KiB. All VPM codec aliases, streaming
decoders and BOM behavior are retained.

The source must implement the modern Node readable-stream methods `on`,
`removeListener`, `unpipe` and `pause`, and emit Buffer or Uint8Array chunks.
Do not call `setEncoding` on the source. WHATWG streams and raw-body 4's
`getRawBodyWeb`/custom decoder API are outside this package's current API.

## Errors and ownership

Each read removes its own listeners when it settles. Errors
unpipe and pause the stream, preserving the caller's ability to send an HTTP
response. The caller remains responsible for draining or destroying the source.
The package does not destroy the request socket or remove unrelated listeners.

| Type | Status | Meaning |
| --- | --- | --- |
| `entity.too.large` | 413 | Declared or received bytes exceed the limit. |
| `request.size.invalid` | 400 | Received bytes differ from the expected length. |
| `request.aborted` | 400 | Abort or close before completion; `code` is `ECONNABORTED`. |
| `encoding.unsupported` | 415 | Unknown decoder name. |
| `stream.encoding.set` | 500 | The source already has an encoding or emits strings. |
| `stream.not.readable` | 500 | The source has ended, closed or been destroyed. |
| `stream.chunk.invalid` | 500 | The source emits another non-byte value. |

Errors carry `status`, `statusCode`, `type` and relevant `limit`, `received`,
`expected`, `length` or `encoding` fields. Source and decoder exceptions retain
their identity and may lack HTTP metadata; the declarations reflect that.

## Compatibility and improvements

This independent implementation targets **raw-body 3.0.2**, used by body-parser 2.4.0 in the
Express 5.3.0 / Functions Framework 5.0.2 consumer fixture. As checked on
2026-12-16, VentiMath Functions resolves this exact version. Version 4 uses
TextDecoder by default and is outside body-parser’s declared 3.x range.

- A premature close rejects instead of leaving the callback or Promise pending.
- A body exceeding its declared length fails as soon as the excess arrives.
- Malformed lengths, and malformed, negative or NaN limits, fail explicitly.
  Invalid values cannot silently disable limits or length checks.
- Decoder exceptions and invalid chunks enter the normal cleanup/error path.
- Listener registration rolls back on failure or reentrant completion. Callback
  async resources are explicitly destroyed, even when the callback throws.
- Modern stream methods replace `unpipe` and its Node 0.8 compatibility logic.
  Three direct dependencies are all VPM packages: `vbytes`, `vhttp-errors` and
  `viconv-lite`. Including `vstatuses`, the complete external tree has four packages.
- Binary assembly grows geometrically for fragmented requests. Empty chunks
  consume no extra storage. Limits use the native byte count of the view.

## Verification

The [test record](test/verification.json) covers Node 24 and Bun. Of 54 original
checks, 51 pass unchanged. Two pass plain EventEmitters, including one sending
strings. Modern byte streams support zero-length reads. The third expects 413
after a false length is exceeded. VPM returns 400 as soon as that length is
exceeded, with 413 taking precedence when the same chunk crosses both bounds.

Run `node --test packages/vraw-body/test/*.test.cjs` or
`bun test packages/vraw-body/test/*.test.cjs` from the repository root.
The [process benchmarks](bench/README.md) include assembly and decoding.
[Provenance](PROVENANCE.json) identifies the test-only control. Its fixture
hashes and licenses stay outside the installed runtime.
