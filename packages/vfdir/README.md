# vfdir

Directory discovery for Vite 6.4.1 and tinyglobby 0.2.15 and 0.2.17.
Targets the path-list API of fdir 6.5.0.

```js
import { fdir } from "vfdir"

const files = new fdir()
  .withRelativePaths()
  .exclude(name => name === "node_modules")
  .glob("**/*.{ts,tsx}")
  .crawl("src")

const paths = await files.withPromise()
```

A crawl captures the current filters and options. Each sync, promise or
callback invocation starts a separate walk. The synchronous walk follows
directory order depth first. Concurrent walks can finish in a different
order. Sort the results if order matters.

- Use withBasePath for paths under the given root, withFullPaths for
  absolute paths or withRelativePaths for paths relative to the root.
  Otherwise files are reported by basename. Directory names include a
  trailing separator except the relative root, represented by a dot.
- Use exclude to prune a directory before reading it. A filter affects
  output only. Globs use [vpicomatch](../vpicomatch) with hidden entries
  enabled by default. Use globWithOptions for explicit settings.
- The asynchronous driver runs up to 16 filesystem operations at a time.
  An abort stops new work and returns accumulated results. Filesystem
  errors are skipped unless withErrors is enabled. Predicate exceptions
  propagate in either mode.
- By default symlinks are listed as files. Set excludeSymlinks to skip
  them, or resolveSymlinks to follow them under their logical names.
  The latter keeps sibling aliases and detects cycles per branch.
  The withSymlinks builder selects full paths and resolves names by
  default. Use its resolvePaths option to keep aliases.

Supports path arrays only. Grouped output, count summaries, deprecated
aliases and compatibility with internal walker state are outside the
tested scope. The package is unpublished.

[Caller checks](../../scripts/vite-files-conformance#directory-discovery) ·
[Measurements](bench/results) · [Provenance](PROVENANCE.json)
