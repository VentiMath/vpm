# vtapable

Hook registration and dispatch for the resolver used by Tailwind. Targets
tapable 2.3.6 and the 2.3.0 caller contract, with no runtime dependencies.
The implementation stores listeners in registration order within each stage.
It dispatches them directly without generating or evaluating JavaScript.

```js
const { AsyncSeriesBailHook } = require("vtapable")
const lookup = new AsyncSeriesBailHook(["path"])
lookup.tap("theme", path => path === "theme" ? "theme.css" : undefined)
lookup.callAsync("theme", (error, file) => console.log(file))
```

`SyncHook`, `AsyncSeriesHook` and `AsyncSeriesBailHook` support named taps,
`stage`, `before`, `withOptions`, `isUsed`, `callAsync` and `promise`. Only
synchronous hooks have `call`. The series hooks accept synchronous, callback
and promise listeners. Only `undefined` continues a bail hook. A tap registered
during dispatch applies on the next invocation. A callback can complete its tap
once. Successful completion passes a null error, as in 2.3.6.

Parallel, loop and waterfall hooks, interception, hook maps, context injection
and the webpack plugin API are outside this package's scope.

[Resolver checks](../../scripts/tailwind-resolve-conformance) · [Measurements](bench/results)
