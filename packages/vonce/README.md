# vonce

An independent implementation of `once` 1.4.0 with private call state, safe callback metadata,
self-contained TypeScript declarations, and zero runtime dependencies. It removes
`wrappy` 1.0.2. Express 5 uses this helper for its `app.listen()` callback.

```js
const once = require('vonce');
// Also: import once, { strict, proto } from 'vonce';

const initialize = once(() => ({ ready: true }));
initialize.called; // false
const result = initialize();
initialize() === result; // true
initialize.called; // true
initialize.value === result; // true

const submit = once.strict(() => 'submitted');
submit(); // 'submitted'
// submit(); // throws on every subsequent call
```

## Contract and improvements

`once(callback)` returns a wrapper that forwards its first call's receiver and
arguments and caches the exact result, including objects and Promises. The
wrapper clears its reference to the callback **before it starts**. This marks
the call as consumed even if the callback throws. A reentrant call returns
undefined until the first call finishes. A synchronous exception propagates
unchanged and leaves the wrapper called with an undefined value; later calls
return undefined. A rejected Promise remains the same rejected Promise. There
is no automatic retry or reset.

`once.strict(callback)` has the same first-call behavior, but every repeated or
reentrant call throws a new Error. Its read-only `onceError` contains the error
message based on the callback's name at construction. Callback validation happens
when the wrapper is created.

- **Private state.** Upstream stores its control state in mutable public fields,
  then lets `wrappy` copy callback metadata over them. A callback decorated with
  `called: true` and `value: 'forged'` can therefore never execute. VPM ignores
  these reserved decorations and stores state in closures. Public `called` and
  `value` are enumerable, nonconfigurable read-only accessors, present from
  construction. Freezing a wrapper still permits its callback to run normally.
- **Descriptor-preserving metadata.** Own enumerable string and symbol properties
  are copied without evaluating their getters or invoking the `__proto__` setter.
  `called`, `value`, `onceError`, and the wrapper's own function properties
  (`name`, `length`, `prototype`) are reserved. Other descriptor flags and accessors
  survive. Nonenumerable callback decorations do not copy. Native invocation
  still works if the callback has an `apply` decoration. Decorations can shadow
  the returned function's inherited methods, so invoke such wrappers directly.
- **No helper dependency.** Wrapping and decoration handling live together in
  this package. There is no runtime `wrappy` import. The built-in
  `node:util.types.isProxy` selects the safe enumeration path; it is supported by
  both Node and Bun and adds no external package dependency.

These are intentional changes to writable-state and metadata behavior, not
complete behavioral identity with upstream. Code that resets `called`, assigns
`value` or customizes `onceError` must change. Metadata accessors now execute when
read on the wrapper, with the wrapper as their receiver. Callable proxies may execute their native property
traps. Strict mode also reads the callback's `name` to construct its error text.

`once.proto()` explicitly installs nonenumerable `Function.prototype.once()` and
`onceStrict()` helpers. Importing the package never installs them. Repeating the
installation is harmless. Existing unrelated methods cause a TypeError before any
installation. If one helper was deleted the other can stay locked in place. Normal function calls are preferred. TypeScript
users who opt in can explicitly annotate a function as `once.WithPrototype<F>`.
The package does not augment global Function types.

Declarations preserve the receiver, arguments, result and declared metadata of
ordinary callbacks. The normal result includes undefined to account for reentrancy
and previous synchronous failure. Generic/overloaded callback inference uses the
final signature. Declarations cannot establish which metadata is enumerable.

## Verification

The [test record](test/verification.json) covers 21 local tests on Node 24 and
Bun, including 1,000 generated comparisons. All four original `once` tests run
against both implementations. Three agree. The fourth assigns a custom message
to `onceError`. The test adapter requires that assignment to work upstream and
checks the exact difference in VPM. A strict-mode regression also verifies that
an assignment throws and the original message survives.

Express tests cover successful startup, a later error, an occupied port and a
callback decorated with forged status. The [packed HTTP checks](../../scripts/express-conformance/archives.cjs)
run the package tests against npm and Bun installs and compile TypeScript consumers.

```sh
node --test packages/vonce/test/*.test.cjs
bun test packages/vonce/test
node scripts/express-conformance/archives.cjs
```

[Benchmarks](bench/README.md) measure creation, metadata, first invocation and
cached calls in separate processes. Earlier JSON files cover older implementations.

## Distribution and provenance

This workspace package targets Node 24+ and Bun. It has no public release yet.
The runtime is written in house. The pinned `once` and `wrappy` implementations
and original tests are comparison fixtures only. See [provenance](PROVENANCE.json)
and the [ISC notices](LICENSE).
