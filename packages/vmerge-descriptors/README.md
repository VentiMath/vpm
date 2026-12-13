# vmerge-descriptors

An independent implementation of `merge-descriptors` 2.0.0 that includes symbol properties,
validates inputs explicitly, and preserves native descriptor semantics. Zero
runtime dependencies, CommonJS and native ESM imports, and self-contained
TypeScript declarations. Express uses this utility for its general application mixin path.
VPM Express handles ordinary startup objects directly and falls back to this
helper for proxy sources and unusual prototype chains.

```js
const merge = require('vmerge-descriptors');
// Also: import merge from 'vmerge-descriptors';

const key = Symbol('metadata');
const source = Object.defineProperties({}, {
  hidden: { value: 42, enumerable: false },
  [key]: { get() { return this.hidden; }, enumerable: false },
});
const destination = merge({}, source);
destination[key]; // 42; the getter was not called during the merge

merge({ value: 1 }, { value: 2 }, false); // preserves value: 1
```

## API and improvements

`merge(destination, source, overwrite = true)` copies own property descriptors
and returns `destination`. Both endpoints must be non-null objects or functions;
`overwrite` must be a boolean (omitting it or passing undefined selects true).
Arrays, null-prototype objects and callable destinations work with normal native
property-definition behavior. With `overwrite: false`, existing **own** keys are
preserved; inherited keys do not prevent copying.

- **Symbols included.** Both string and symbol keys are captured before copying,
  including nonenumerable properties. Upstream silently omits symbols. On Node,
  ordinary objects use separate name and symbol lists. Proxies retain one
  `Reflect.ownKeys` call and its original order. Bun uses `Reflect.ownKeys`
  throughout. Built-in `node:util.types.isProxy` distinguishes the proxy path;
  this adds no external package dependency.
- **Explicit contracts.** Primitives and nonboolean overwrite values throw a
  TypeError before copying, instead of being boxed, ignored or interpreted by
  truthiness. This intentionally tightens upstream's accepted inputs.
- **Disappearing keys.** A source key removed after enumeration is skipped. An
  inherited replacement is never copied. Upstream throws when handed the missing
  descriptor in this situation.

Both versions preserve getters/setters without evaluating them, property flags,
shallow object references, and safe descriptor-based handling of `__proto__`.
These inherited strengths are not claimed as new fixes. This operation does not
clone values or prototypes. Copying properties from a function into an object does
not make the object callable.

The merge is **not atomic**: a nonconfigurable conflict, nonextensible destination,
or throwing proxy trap can leave earlier properties copied. Native proxy traps
and definition errors remain observable. The key list is captured once, while
descriptors are read when each key is reached; this is not a transactional snapshot.
With overwrite false, a preserved destination key also skips reading the source's
descriptor.

Types describe ordinary resulting object shapes: source property types win by
default, destination types win with false, and a dynamic boolean yields a union.
The destination's final call/construct signature is retained. Types cannot model
own versus inherited keys, proxy effects or changes to other aliases of the
mutated destination; overloaded/generic signatures and exotic descriptor changes
can require an explicit application type.

## Verification

The [original seven cases](test/fixtures/upstream-tests.txt) run against both
the unmodified 2.0.0 control and VPM. A small test adapter maps the AVA checks
to strict assertions. The native TypeError text for a nonconfigurable property
is checked separately on Bun because its wording differs from Node.

Nineteen additional cases include 1,000 generated descriptor combinations,
accessor preservation, interleaved proxy keys, disappearing properties,
definitions that create later keys, partial failure and overlapping typed
arrays. Eight Express startup tests verify the application path, including
the full fallback when an EventEmitter prototype is a proxy.

```sh
node --test packages/vmerge-descriptors/test/*.test.cjs packages/vexpress/test/startup.test.cjs
bun test packages/vmerge-descriptors/test/*.test.cjs packages/vexpress/test/startup.test.cjs
```

[Verification record](test/verification.json) and [isolated benchmarks](bench/README.md).

## Distribution and provenance

Use the workspace or pack a local archive with `bun pm pack --ignore-scripts`.
A combined HTTP release is pending. The independent runtime has no package
dependencies. [Provenance](PROVENANCE.json) pins the upstream archive, original
test suite and compatibility fixture hashes. The upstream code remains confined
to test fixtures. [LICENSE](LICENSE) retains the MIT notices.
