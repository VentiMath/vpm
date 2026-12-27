# vionic-utils-array

Ordered array operations for the executable lookup in Capacitor 8.2.0
and @ionic/utils-subprocess 3.0.1. The comparison target is
@ionic/utils-array 2.1.6. This package has no runtime dependencies.

```js
import { concurrentFilter, map } from "vionic-utils-array";

const groups = await map(programs, name =>
  concurrentFilter(pathsFor(name), isExecutableFile)
);
```

`map`, `filter` and `reduce` await each callback in order. In contrast,
`concurrentFilter` starts all checks immediately and returns matches in
the original order. It retains the value passed to each predicate.
The first directory in PATH therefore wins even when a later directory
responds sooner. Predicates receive one argument. A rejection or synchronous
throw rejects the operation. Already started checks may still complete.

The synchronous helpers include `conform` for a scalar or list, plus
`splice`, `move` and `replace` for edits that leave the input untouched.

Two differences from 2.1.6 are covered by tests.

- A concurrent filter skips holes in a sparse array. The control throws
  on holes. Values explicitly set to undefined still reach the predicate.
- `replace(items, items.length, value)` returns an unchanged copy. The
  control appends an element despite documenting an out-of-range no-op.

[Caller checks](../../scripts/native-run-conformance#executable-lookup-order) · [Measurements](bench/results)
