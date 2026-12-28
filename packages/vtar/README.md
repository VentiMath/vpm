# vtar

Extract Capacitor templates into a private build directory. This independent
implementation covers the file-based calls in Capacitor 8.2.0. The reference
is tar 7.5.23. The application lock also resolves 7.5.11.

~~~js
import { extract } from "vtar";
await extract({ file: "android-template.tar.gz", cwd: "./android" });
~~~

The caller creates the destination first. Both `extract` and `x` return a
promise. Use plain or gzipped USTAR with UTF-8 paths, regular files and
directories. The input and expanded archive are each limited to 32 MiB.
There can be at most 4,096 headers, 8,192 paths including parents and
32 components per path. Decompression and validation run in memory.

Header checksums, sizes, end blocks, path collisions and existing destination
types are checked before writing. Absolute paths, parent traversal, links,
special files, extension records and ambiguous Windows names are rejected.
Files receive the low nine permission bits subject to umask and their recorded
modification time. Directories use local defaults. Each file is replaced by
rename. An I/O failure can leave earlier files in place. Use an exclusive
destination with no concurrent writers. Streaming, creation, general PAX
archives, ownership and extraction options are outside this scope.

[Capacitor checks](../../scripts/native-run-conformance#capacitor-templates) ·
[Benchmarks](bench/results) measure repeated extraction over existing files.
