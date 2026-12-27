# vyauzl

Read Android APK manifests and extract iOS IPA entries through the ZIP API
used by native-run 2.0.3. The comparison targets are yauzl 3.4.0 and the
installed 2.10.0. The implementation uses [vfd-slicer](../vfd-slicer)
for shared reads, [vbuffer-crc32](../vbuffer-crc32) for checksums and the
runtime's raw DEFLATE decoder.

```js
import { openPromise } from "vyauzl";

const archive = await openPromise("sample.apk");
for await (const entry of archive.eachEntry()) {
  if (entry.fileName !== "AndroidManifest.xml") continue;
  const stream = await archive.openReadStreamPromise(entry);
  for await (const bytes of stream) consume(bytes);
  break;
}
```

### Reading an archive

Use `open`, `fromFd` or `fromBuffer` with a callback and optional
`{ lazyEntries: true }` for explicit `readEntry()` requests. Listen for
`entry`, `end` and `error`. The Promise variants select lazy mode for
`eachEntry()`. Paths close automatically by default. For an existing file
descriptor, call `close()` or enable `autoClose`. Closing stops new reads
and lets previously requested streams finish.

The reader fetches metadata in bounded windows and supports single-volume
ZIP and ZIP64 archives, stored and deflated data, data descriptors, UTF-8,
CP437 and validated Unicode paths. Decoded names reject absolute paths,
parent segments and embedded nulls. With `decodeStrings: false` the caller
receives raw filename bytes and is responsible for their interpretation.

### Reading an entry

`openReadStream(entry, callback)` also supports the options argument before
the callback. Full decoded streams check the uncompressed length and CRC32
before successful completion. The controls accept an altered central
checksum in the comparison fixture. Handle stream errors and commit output
only after successful completion. A consumer can receive data before the
final checksum is known.

Byte ranges use an inclusive start and exclusive end. Set
`decodeFileData: false` for raw compressed ranges. Raw or partial reads
cannot verify the complete decoded payload. Size and checksum checks stay
enabled for full decoded streams. There is no application-specific total
extraction quota in the reader.

Encrypted and multi-volume archives, arbitrary random access adapters,
the low-level local header API and extended timestamp interpretation are
outside this package's scope.

[Caller checks](../../scripts/native-run-conformance#zip-entry-streams) · [Measurements](bench/results)
