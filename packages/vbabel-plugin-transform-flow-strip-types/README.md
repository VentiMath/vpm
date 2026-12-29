# vbabel-plugin-transform-flow-strip-types

Removes Flow syntax before a JavaScript codemod runs. Targets the `@babel/plugin-transform-flow-strip-types` 7.29.7 path in Babel's Flow preset and jscodeshift 17.3.0. It uses [VPM's Flow syntax plugin](../vbabel-plugin-syntax-flow) and the caller's Babel parser, traversal and generator.

```js
const { transformSync } = require("@babel/core");
const strip = require("vbabel-plugin-transform-flow-strip-types").default;
const { code } = transformSync("// @flow\nconst n: number = read();", {
  plugins: [[strip, { requireDirective: true }]],
  configFile: false,
  babelrc: false,
});
// const n = read();
```

- `all` controls ambiguous generic calls. Flow declarations, casts, type-only imports and exports disappear. Mixed imports keep runtime bindings, and side-effect imports remain.
- `requireDirective` leaves plain JavaScript alone and rejects annotations without a directive. Like the target, both `@flow` and `@noflow` qualify. VPM matches whole directives, preserving unrelated words such as `@flowish` and email addresses.
- By default uninitialized public fields without decorators disappear. With `allowDeclareFields`, ordinary fields remain and declared fields disappear. Private fields and initializers retain their runtime behavior.

This is a stripping pass. It provides no type checking, runtime enum generation or Hermes parsing. TypeScript remains the responsibility of the TypeScript transform.

[Caller checks](../../scripts/pirates-conformance#babel-plugin-transform-flow-strip-types) · [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
