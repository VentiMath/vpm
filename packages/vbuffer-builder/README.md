# vbuffer-builder

A growable binary buffer for Node and Bun with zero runtime dependencies. Earlier Sass hosts used this API to build packet headers. Sass Embedded 2.3.0 handles headers internally and does not require this package.

```js
import BufferBuilder from 'vbuffer-builder';
const header = new BufferBuilder(8).appendUInt8(0x80).appendUInt8(1);
const packet = Buffer.alloc(header.length + 128);
header.copy(packet);
```

The builder supports chainable integer, float, string, null-terminated string, byte-array and fill appends. `get()` returns an independent Buffer. `copy(target, targetStart, sourceStart, sourceEnd)` copies the written range and returns the number of bytes copied. Empty ranges copy zero bytes. An invalid numeric write leaves the written length and contents intact.

[Provenance](PROVENANCE.json) · [Standalone checks](../../scripts/varint-conformance/README.md) · [Benchmarks](bench/results/README.md)
