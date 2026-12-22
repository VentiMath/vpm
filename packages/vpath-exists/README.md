# vpath-exists

File existence checks for package discovery. The site installs find-up 4 through yargs. The Astryx toolchain also reaches locate-path 3 through Babel register, find-cache-dir and pkg-dir.

Use the callable for promise-based access checks or sync for a synchronous check. Both follow symlinks and report missing paths and inaccessible targets as false. This is a point-in-time observation only.

```js
const exists = require("vpath-exists")
const present = exists.sync("package.json")
```

The asynchronous path uses the native promises API. Both forms report malformed paths as false, matching 4.0.0. The older 3.0.0 asynchronous function can reject malformed arguments. The callers supply resolved file paths.

See the [path-exists 4.0.0 comparison](../../scripts/testing-library-conformance#path-exists), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
