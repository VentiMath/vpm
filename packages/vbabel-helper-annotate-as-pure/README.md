# vbabel-helper-annotate-as-pure

Attach a pure annotation to a Babel expression node or a live traversal path. This package has no runtime dependencies.

```js
import annotateAsPure from "vbabel-helper-annotate-as-pure";

// The transform has established that this generated call is safe to remove.
annotateAsPure(generatedCall);
```

CommonJS callers use `require("vbabel-helper-annotate-as-pure").default`. The helper returns `undefined`. It prepends a fresh `/*#__PURE__*/` block to the node's leading comments, preserves other comments, and recognizes existing `#__PURE__` and `@__PURE__` markers. A removed path has no node to annotate, so it stays untouched.

The caller must decide whether the call is pure. A bundler may discard an unused annotated call. Marking an operation with side effects can change the behavior of a program.

[Caller checks](../../scripts/babel-expression-conformance#pure) cover TypeScript enum and class field transforms. [Measurements](bench/results) cover new calls, existing comments and repeated annotation.
