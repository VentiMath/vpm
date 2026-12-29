# vbabel-preset-flow

Babel preset for JavaScript codemods with Flow annotations. Targets `@babel/preset-flow` 7.29.7 in jscodeshift 17.3.0. It joins [the stripping transform](../vbabel-plugin-transform-flow-strip-types) and [the syntax plugin](../vbabel-plugin-syntax-flow) with the caller's Babel compiler.

```js
const { transformSync } = require("@babel/core");
const flow = require("vbabel-preset-flow").default;
const result = transformSync("const count: number = 3", {
  filename: "convert.js",
  presets: [[flow, { ignoreExtensions: false }]],
  babelrc: false,
  configFile: false,
});
```

The preset forwards `all` and `allowDeclareFields` to the transform. By default Babel enables it for every filename. Setting `ignoreExtensions: false` skips lowercase `.ts` and `.tsx`, including `.d.ts`. It still runs for unnamed input and `.mts` or `.cts`, matching the 7.29.7 preset. The worker independently chooses its TypeScript preset for TS and TSX.

The experimental Hermes option passes a plugin name to the host. Installing or running Hermes is outside the tested worker path.

[Worker comparisons](../../scripts/pirates-conformance#babel-preset-flow) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
