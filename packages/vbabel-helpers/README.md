# vbabel-helpers

Build declarations for Babel Core's helper injection. The reference is @babel/helpers 8.1.8. The supported catalog covers 31 helpers for public and private class fields, private methods, inherited access, object copying, module interop, coercion and relative TypeScript extensions.

```js
import { get, getDependencies } from "vbabel-helpers";

const dependencies = getDependencies("defineProperty");
const helper = get("defineProperty", name => ({
  type: "Identifier", name: "runtime_" + name
}), "installField", ["value"]);
```

The caller provides a reference to each dependency. Resolve dependencies recursively before installing the returned statements. Each request gets a fresh tree. The implementation parses its own source templates with [vbabel-parser](../vbabel-parser) on first use. Local names avoid collisions with the supplied references and bindings. The returned `globals` let Core rename shadowed built-ins.

## Scope

`list` contains the supported names. Use `minVersion` to query Babel's version floor for a helper. An unsupported lookup raises `BABEL_HELPER_UNKNOWN`. These templates keep stable exported functions, so the assignment mapper passed to `adjustAst` has no reassignments to visit. Accessors use native `Reflect.get` and `Reflect.set`, removing the fallback dependency edges for those two helpers. Generated code expects modern JavaScript including `Object.hasOwn`. Error messages, local names and emitted statement layout can differ.

This is a build-time package. Precompiled UI dependencies that import runtime files use [vbabel-runtime](../vbabel-runtime). This catalog leaves out async lowering, generators, decorators and general-purpose polyfills.

[Checks](../../scripts/babel-language-conformance#helpers) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
