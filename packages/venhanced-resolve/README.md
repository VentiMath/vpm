# venhanced-resolve

Resolves Tailwind CSS imports and JavaScript plugins in a Vite build. The
package targets the synchronous filesystem configurations in Tailwind's
Node adapter 4.1.4, tested against enhanced-resolve 5.20.0 and 5.27.3.
Its only package dependency is [vtapable](../vtapable).

```js
const fs = require("node:fs")
const { CachedInputFileSystem, ResolverFactory } = require("venhanced-resolve")
const fileSystem = new CachedInputFileSystem(fs, 4000)
const styles = ResolverFactory.createResolver({
  fileSystem, useSyncFileSystemCalls: true,
  extensions: [".css"], mainFields: ["style"], conditionNames: ["style"]
})
styles.resolve({}, process.cwd(), "tailwindcss/theme.css", {}, (error, file) => {
  if (error) throw error
  console.log(file)
})
```

Both `resolve` and `resolveSync` follow local paths, ancestor module directories,
absolute module roots, scoped names, main and index files, conditional package
exports, wildcard subpaths and symlinks. Queries and fragments survive lookup.
The caller chooses import or require conditions and controls any retry.
The resolver exposes resolve, result, resolveStep and noResolve hooks.

The cache retains at most 8,192 metadata entries per filesystem, including
missing files. Pass changed paths to `purge` before the TTL expires or call
`purge()` to clear it. Stylesheet contents are read directly.

The public surface is limited to the factory and cached filesystem above.
Webpack plugin chains, package imports maps, browser aliases, the standalone
callable export and asynchronous filesystem adapters are outside this scope.
Unknown configuration keys raise an error.

[Caller checks](../../scripts/tailwind-resolve-conformance) · [Measurements](bench/results)
