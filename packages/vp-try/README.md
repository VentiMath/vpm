# vp-try

Immediate promise invocation for concurrency-limited file lookup. The site toolchain uses p-limit 2.3.0 via p-locate when locating package files. The queue passes each operation and its arguments directly to p-try.

The function starts the operation synchronously and returns a promise for its eventual value. Synchronous exceptions and thenable failures become rejections. It requires the native Promise.try available on the target Node 24 and Bun 1.4.4 runtimes.

```js
const run = require("vp-try")
run(JSON.parse, '{"ok":true}').then(console.log)
```

Bind the runtime primitive to Promise and preserve the CommonJS default alias. No async trampoline or additional wrapper promise is needed.

See the [p-try 2.2.0 comparison](../../scripts/testing-library-conformance#p-try), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
