# vbabel-helper-module-imports

Inject imports through a Babel 7 program path or a descendant path.

```js
import { addNamed, addSideEffect } from "vbabel-helper-module-imports";

addSideEffect(path, "./setup");
const local = addNamed(path, "read", "./data", { nameHint: "readRecord" });
```

Use `addDefault`, `addNamed`, `addNamespace`, or an `ImportInjector` instance to obtain the expression to use at a call site. `addSideEffect` inserts a dependency and returns null. `isModule` checks a resolved program path.

The host scope allocates names. Compatible imports can share a declaration. An ordinary value import stays separate from a type-only declaration or an import with attributes. Non-identifier export names use string literals. CommonJS injection supports Babel, compiled and uncompiled dependencies, live references and context-free calls. In modules, `importPosition: "after"` requests insertion after existing imports.

The only package dependency is VPM's identifier validator. The calling transform supplies Babel paths and the helper hub. See [caller checks](../../scripts/babel-modules-conformance#imports) and [benchmarks](bench/results).
