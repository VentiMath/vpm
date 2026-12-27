# vbuffer-crc32

Compute the CRC32 of ZIP filename bytes using the runtime's built-in
`node:zlib` operation. When native-run reads APKs and IPAs, yauzl checks
the original filename's checksum before using a Unicode path from the
ZIP metadata. The package has no runtime dependencies.

```js
import crc32 from "vbuffer-crc32";

const filename = Buffer.from("Payload/Demo.app/Info.plist");
const checksum = crc32.unsigned(filename);
const partial = crc32("Payload/");
crc32.unsigned("Demo.app/Info.plist", partial) === checksum; // true
```

The callable export returns a fresh four-byte, big-endian Buffer.
`signed` and `unsigned` return numbers. Continue a checksum by passing
either representation as the second argument. A numeric input counts
zero bytes, up to 4,294,967,295, using at most 64 KiB of reusable storage.

The comparison targets are buffer-crc32 1.0.0 and the 0.2.13 used by
yauzl 2.10.0. In addition to UTF-8 strings and Buffers, the VPM version
takes typed arrays and DataViews and reads only the selected bytes.
Seeds must be signed or unsigned 32-bit integers or exactly four bytes.
Use the same original byte sequence when checking ZIP metadata.

[Caller checks](../../scripts/native-run-conformance#zip-filename-checksums) · [Measurements](bench/results)
