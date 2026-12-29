# vgraceful-fs

A callback filesystem for jscodeshift 17.3.0, enhanced-resolve 5.20.0, jsonfile 6.2.0 and the filesystem adapters in fs-extra 9.1.0 and 11.3.4. The compatibility target is graceful-fs 4.2.11.

~~~js
import fs from "vgraceful-fs";

fs.readFile("src/example.ts", "utf8", (error, text) => {
  if (error) throw error;
  console.log(text.length);
});
~~~

The default and CommonJS exports provide a private copy of the native file APIs. Importing the package leaves the process working directory functions and the native file APIs untouched. Use `gracefulify(adapter)` to extend a caller-owned filesystem in place.

- On EMFILE or ENFILE, callback reads, directory listings, opens, writes, appends and copies wait in a FIFO queue. Each filesystem owns one timer. The first failure starts a 60-second retry window for that request. Other requests closing files cannot extend it.
- A successful close through the adapter wakes a queued operation. A periodic retry handles descriptors released elsewhere. Directory listings use the reference sort order.
- Descriptor reads retry EAGAIN at most ten times. Other failures go straight back to the caller.

The typed surface covers the file operations used by the checked callers. Promise APIs, stream factories and other native methods keep the runtime's behavior. Legacy platform workarounds, global patch mode and custom stream retries are outside this scope.

[Caller and pressure checks](../../scripts/pirates-conformance#graceful-fs) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
