# vdetect-libc

Select Linux native bindings for Lightning CSS and the optional Parcel watcher. The reference API is detect-libc 2.1.2. Both CommonJS and ESM expose the same values.

```js
import { familySync, MUSL } from "vdetect-libc";

if (process.platform === "linux" && familySync() === MUSL) {
  // Select the musl build.
}
```

- `family()` and `familySync()` return `GLIBC` (`"glibc"`), `MUSL` (`"musl"`) or `null` for an unknown family or another operating system.
- `isNonGlibcLinux()` and `isNonGlibcLinuxSync()` are true on Linux whenever the result differs from `GLIBC`, including an unknown result.
- `version()` and `versionSync()` return a version string or `null`. The methods without `Sync` return promises.

The detector checks the running executable’s ELF interpreter first. It reads 2 KiB initially and can extend that prefix to 16 KiB. It accepts 32-bit and 64-bit headers in either byte order. In a simulated 32-bit ARM environment without a runtime report or ldd, this identified the musl loader where 2.1.2 returned `null`.

If the interpreter is unavailable or unrecognized, detection checks the runtime report and up to 16 KiB of `/usr/bin/ldd`. Static binaries, nonstandard paths or restricted hosts can still yield `null`. Results are cached within the module, and concurrent async requests share a lookup. Only an explicit version request can run `/usr/bin/ldd --version`, with a one-second timeout and a 64 KiB output limit.

[Caller checks](../../scripts/vite-react-conformance#libc) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
