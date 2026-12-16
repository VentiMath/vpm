# viconv-lite

Convert byte streams and strings in VPM’s HTTP body readers and legacy fetch conversion API. This implementation targets iconv-lite 0.7.3 on Node 24 and Bun, with all 414 public names and aliases and no external runtime dependencies.

```js
const { encode, decode, getDecoder } = require('viconv-lite')
const bytes = encode('Привет', 'windows-1251')
decode(bytes, 'windows-1251') // 'Привет'

const reader = getDecoder('gb18030')
reader.write(Buffer.from('9439da', 'hex')) // ''
reader.write(Buffer.from('33', 'hex'))    // '💩'
reader.end()
```

Use `getEncoder` and `getDecoder` for incremental conversion. Flush each converter with `end()`. `encodeStream` and `decodeStream` return native transforms with backpressure, async iteration and `collect(callback)`. The CommonJS default and named ESM exports share the implementation. See the [type declarations](index.d.ts).

## Data and boundaries

The runtime uses Node buffers, string decoders and VPM codecs. The [catalog generator](test/catalog.cjs) extracts aliases, character mappings and encoding exceptions from the licensed fixture. The [data inventory](PROVENANCE.json) lists the unchanged multibyte tables and union of encoding names. The test fixtures stay out of the archive.

- Decoders preserve split GB18030 supplementary characters, Big5 combining sequences, UTF-16 surrogate pairs, and UTF-7 shifts. They copy pending bytes so the caller may reuse its buffer.
- Automatic UTF-16 and UTF-32 detection checks the BOM and the distribution of zeros. Ambiguous input defaults to little endian. Specify an explicit byte order for deterministic decoding. An explicit `defaultEncoding` must match the character width. UCS-4 names are also accepted for UTF-32.
- GB18030 pointers beyond U+10FFFF produce a single replacement character. An incomplete CESU-8 sequence emits one replacement at flush. The comparison library can produce unpaired surrogates or a spurious zero in these cases.
- Use strings for text and encoding names, including numeric aliases such as `'1251'`. Decoding accepts a Buffer or Uint8Array. Invalid inputs throw. `encodingExists` returns false for invalid names. Options are copied from own properties and validated before use.
- The four private upstream codec constructors and internal search helpers are outside the public API. Add custom aliases through the default export’s `encodings` after initialization. Clear affected `_codecDataCache` entries if changing an already resolved alias.

## Verification

[Checks](test/verification.json) cover all public aliases, every single-byte character table, multibyte byte pairs, reverse mapping priorities, chunk splits and installed callers. The upstream comparison records differences for coercion and private internals. [Benchmarks](bench/README.md) include whole-buffer conversion and a split UTF-8 request body.
