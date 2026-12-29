# vfind-cache-dir

Locate a package's tool cache. This independent implementation targets find-cache-dir 2.1.0 as used by Babel Register 7.29.7. Its sole runtime dependency is [vpkg-dir](../vpkg-dir).

```js
import findCacheDir from "vfind-cache-dir";

const directory = findCacheDir({ name: "@babel/register" });
const entry = findCacheDir({ name: "builder", cwd: "tools", create: true, thunk: true });
const file = entry?.("index.json");
```

CommonJS callers use `require("vfind-cache-dir")`. The default call looks for the nearest package from the working directory and returns an absolute path under `node_modules/.cache`. A missing package returns `null`, even with `thunk: true`. Babel Register itself handles the home-directory fallback, explicit cache filename and disabled mode.

- `files` accepts a filename or a nonempty array. Relative paths start at `cwd`. Multiple paths use their common ancestor. A single string works even though the pinned control throws on this documented form.
- `create: true` creates the cache directory recursively. Otherwise lookup leaves the filesystem untouched. A thunk joins relative parts without creating descendants.
- Scoped and nested names are supported. Empty names, absolute paths, drive prefixes, NULs and parent segments are rejected. The checks are lexical. Use trusted directories because symlinks can redirect filesystem operations.

See the [caller checks](../../scripts/pirates-conformance#find-cache-dir), [benchmarks](bench/results) and [provenance](PROVENANCE.json).
