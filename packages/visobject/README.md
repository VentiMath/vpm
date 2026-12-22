# visobject

Non-array object checks for nested configuration cloning. The Astryx CLI includes jscodeshift and Babel register. Their clone-deep dependency uses is-plain-object, which first checks candidates with isobject.

The predicate accepts object values other than null and arrays. Dates, typed arrays, maps and class instances pass this first check. The higher-level caller decides whether an object is plain and how to clone it.

```js
const isObject = require("visobject")
isObject({ presets: [] }) // true
isObject([]) // false
```

Array.isArray handles arrays created in another realm without inspecting caller properties or relying on a constructor. The function is also exposed as a TypeScript type guard.

See the [isobject 3.0.1 comparison](../../scripts/testing-library-conformance#isobject), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
