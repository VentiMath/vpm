# vtinyglobby

Synchronous and asynchronous file discovery for Vite 6.4.1. The package
targets tinyglobby 0.2.17 and includes comparisons with 0.2.15.

```js
import { glob, globSync, escapePath } from "vtinyglobby"

const routes = escapePath("src/app/(public)")
const views = await glob([routes + "/**/*.tsx", "!**/*.test.tsx"])
const pages = globSync("**/*.html", {
  absolute: true,
  ignore: ["**/node_modules/**", "**/dist/**"]
})
```

The plan finds the common literal directory, prunes excluded branches,
and uses [vfdir](../vfdir) with [vpicomatch](../vpicomatch). Both APIs
return arrays of paths. Sort results for deterministic ordering. The
helpers include escapePath, convertPathToPattern and isDynamicPattern.

The Vite comparisons cover absolute patterns, negative selectors, ignored
directories, dot entries, braces, case selection, directory expansion,
depth and symbolic links. Literal parenthesized routes follow 0.2.17.
The 0.2.15 control misses files under an escaped route group.

The supported scope is Vite's POSIX build paths. Windows drives, debug
logging and every combination of optional glob extensions are outside the
comparison. With directory output enabled, an explicit dot pattern can
return hidden directories that upstream omits. Pruning an ignored parent
also skips its hidden descendants. Case-insensitive matching reports the
on-disk spelling. With extglobs off, literal parentheses can match a path
that the upstream matcher misses.

[Caller checks](../../scripts/vite-files-conformance#vite-glob-discovery) ·
[Measurements](bench/results) · [Provenance](PROVENANCE.json)
