# vbabel-plugin-transform-typescript

TypeScript and TSX transform for the Babel 7 tooling used by jscodeshift. Tested against `@babel/plugin-transform-typescript` 7.29.7. The plugin uses VPM's TypeScript syntax, plugin and class helpers. Babel core supplies parsing, traversal and code generation.

```js
import { transformSync } from "@babel/core";
import typescript from "vbabel-plugin-transform-typescript";

const result = transformSync("export const id = <T,>(x: T): T => x", {
  filename: "id.tsx",
  plugins: [[typescript, { isTSX: true }]],
  sourceMaps: true,
});
```

Run this transform before field and private method transforms. It removes type syntax, preserves JSX for the next compiler stage and initializes parameter properties on each constructor path. Runtime imports remain when their values are used, including JSX factories. Set `onlyRemoveTypeImports` for explicit type imports only. With `allowDeclareFields`, uninitialized fields survive unless declared or abstract.

Two differences from the control are covered by [regressions](../../scripts/babel-members-conformance#typescript). An inner binding around `super()` cannot replace the original parameter value. Files containing only a type star export or a default-exported interface retain an empty export to keep module scope.

This transform does no type checking. Runtime namespaces, enums, import assignments and export assignments raise errors. Decorator transforms and metadata emission are outside the supported scope. The [benchmarks](bench/results) time compilation with source maps on three synthetic inputs.
