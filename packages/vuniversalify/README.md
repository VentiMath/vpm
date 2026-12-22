# vuniversalify

Callback and promise adapters for file and cookie utilities. Capacitor uses fs-extra and jsonfile for project files. MSW also carries the older adapter under tough-cookie.

fromCallback wraps a Node-style error-first operation. fromPromise exposes an optional callback without changing the promise returned to promise callers. Both preserve the receiver and the function name. Only the first success value is used.

```js
const { fromCallback } = require("vuniversalify")
const read = fromCallback(require("node:fs").readFile)
read("package.json", "utf8").then(JSON.parse)
```

The final function argument selects callback mode. Synchronous exceptions from the promised operation propagate directly. Nonstandard multi-value callbacks and cancellation are outside scope.

See the [universalify 2.0.1 comparison](../../scripts/testing-library-conformance#universalify), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
