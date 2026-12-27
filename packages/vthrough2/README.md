# vthrough2

Build a Node transform for native-run's Android Debug Bridge (ADB), emulator
startup and console output. The implementation uses the built-in Transform
on Node and Bun with no package dependencies.

```js
import through from "vthrough2";
import split from "vsplit2";

process.stdin.pipe(split()).pipe(through((bytes, encoding, done) => {
  console.log(bytes.toString());
  done();
}));
```

The callable CommonJS export works with native-run 2.0.3, which expects
through2 4.0.2. The default export and named `transform`, `objectTransform`
and `transformer` follow the Node-facing API of through2 5.0.15.
`through.obj` and `through.ctor` are the object-mode and factory aliases.
Factories can be called with or without `new`. Each stream has its own
merged options.

Use callback transforms and an optional final flush. Call `done()` to
consume a record, `done(null, value)` to forward a result or `done(error)`
to report failure. Async functions may return a single value or skip it
by returning undefined. Byte streams use a default 16 KiB high water
mark, and object streams default to 16 records. Stream close and cleanup
follow the native runtime, including automatic destruction after completion.
The web entry point, generator pipelines and the legacy stream class
identity are outside the scope of this package.

[Caller checks](../../scripts/native-run-conformance#android-stream-transforms) · [Measurements](bench/results)
