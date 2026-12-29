# vpkg-dir

Find the closest package directory. This independent implementation targets the callable and synchronous APIs of pkg-dir 3.0.0 used under Babel Register. It has no runtime dependencies.

```js
import pkgDir, { sync } from "vpkg-dir";

const project = await pkgDir("src/components");
const root = sync("tools");
```

CommonJS callers use `require("vpkg-dir").sync(cwd)`. Both forms start at the supplied path or the current working directory, check each ancestor including the filesystem root, and return the absolute directory path or `null`. The asynchronous form performs nonblocking filesystem checks.

- A manifest must be a regular file or a link to one. An entry named `package.json` that is itself a directory does not qualify. Contents are never parsed.
- Each call observes the current filesystem. Missing entries and non-directory path components let the walk continue. Other filesystem errors propagate so the caller can distinguish them from a missing package.
- The search uses lexical parents. It preserves the supplied path through symlinks. The starting path is a string. This package covers the 3.x API, including its nullable result.

See the [caller comparisons](../../scripts/pirates-conformance#pkg-dir), [measurements](bench/results) and [provenance](PROVENANCE.json).
