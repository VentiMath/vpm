# vbabel-plugin-transform-modules-commonjs

A Babel 7 plugin for the CommonJS conversion used by jscodeshift and the TypeScript preset. It uses [VPM module transforms](../vbabel-helper-module-transforms) and [VPM plugin utilities](../vbabel-helper-plugin-utils) with the host compiler's scope and AST APIs.

```js
import { transformSync } from "@babel/core";
import commonjs from "vbabel-plugin-transform-modules-commonjs";

const output = transformSync('import { count } from "state"; export const read = () => count;', {
  plugins: [[commonjs, { lazy: ["state"] }]],
  sourceMaps: true,
});
```

## Behavior and limits

- Static imports keep source order. Named imports read current values and bare function calls retain their original receiver semantics. The plugin supports Babel, Node and no-interop modes, strictness options and the host's constant re-export and enumerable metadata assumptions.
- Deferred loads cache their first successful result. An explicit side-effect import such as `import "setup"` always runs during initialization, even if a second import from that source requests a binding. Both Babel controls deferred the shared source in this case. Star exports also initialize eagerly.
- The TypeScript preset can select this plugin for CommonJS files. Dynamic imports stay intact unless the host enables dynamic import conversion. `defineCommonJSHook` supports per-file reference and load wrappers.
- Export bindings use enumerable getters. Code that inspects property descriptors or replaces exports for mocking may behave differently. Invalid writes to imported bindings fail at compile time. The tests cover ordinary module reads and writes, not cyclic dependency graphs, arbitrary third-party hooks or strict isolation of CommonJS globals in every destructuring pattern.
- Run type erasure before module conversion. JSX, top-level await, import attributes and `import.meta` need appropriate host support.

See the [caller checks](../../scripts/babel-modules-conformance#commonjs-plugin) and [isolated benchmarks](bench/results).
