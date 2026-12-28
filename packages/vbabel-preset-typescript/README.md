# vbabel-preset-typescript

Babel 7 preset for loading TypeScript transformations in jscodeshift. It selects VPM's [TypeScript transform](../vbabel-plugin-transform-typescript) and [CommonJS transform](../vbabel-plugin-transform-modules-commonjs) using the filename. The reference is `@babel/preset-typescript` 7.29.7.

```js
import { transformSync } from "@babel/core";
import typescript from "vbabel-preset-typescript";

const result = transformSync("export const label: string = 'Ready'", {
  filename: "transform.ts",
  presets: [typescript],
  sourceMaps: true,
});
```

| Input | Behavior |
| --- | --- |
| .ts | Remove types |
| .tsx | Remove types and keep JSX for the next stage |
| .mts | Require module syntax rules and reject ambiguous assertions |
| .cts | Apply strict TypeScript grammar and lower modules to CommonJS |
| Other files | Keep the existing grammar unless extensions are overridden |

Use `allExtensions` with `isTSX` to enable TSX for a custom suffix. The optional `rewriteImportExtensions` pass rewrites relative TypeScript module paths. The standard Babel host supplies the helper for dynamic expressions.

The underlying transform excludes runtime enums, namespaces and TypeScript import and export assignments. This preset does no type checking. CommonJS exports use live getters, so their descriptors and generated code can differ from the control.

[Caller checks](../../scripts/babel-plugin-utils-conformance#preset) · [Measurements](bench/results)
