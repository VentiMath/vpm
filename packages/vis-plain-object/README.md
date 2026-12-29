# vis-plain-object

Decide whether clone-deep can copy a configuration record with the built-in Object constructor. This package implements the callable is-plain-object 2.0.4 contract used by clone-deep 4.0.1 under Babel Register. It depends only on [visobject](../visobject).

```js
const isPlainObject = require("vis-plain-object");
isPlainObject({ presets: [] }); // true
isPlainObject(Object.create({ cache: false })); // true
isPlainObject(Object.create(null)); // false
isPlainObject(new Map()); // false
```

The 2.x distinction matters because the caller allocates a copy with `new source.constructor()`. A null-prototype dictionary normally has no constructor. An object from another JavaScript realm can have its own native Object constructor and still qualify.

The predicate follows inherited constructor data properties. It excludes proxies, tagged objects, accessor constructors and user constructors, including classes with their own `isPrototypeOf` method. That keeps the caller from constructing a second instance of such a class. The local fast path assumes standard, unmodified JavaScript intrinsics. Prototype chains containing proxies may run traps. This check does not validate the contents of an object or protect the caller from getters on the fields it copies.

CommonJS and ESM expose the same function. TypeScript narrows unknown input to a record with unknown field values. The newer named-export API and its different treatment of null-prototype dictionaries are outside this package's scope.

See the [caller checks](../../scripts/pirates-conformance#is-plain-object), [isolated benchmarks](bench/results) and [provenance](PROVENANCE.json).
