# vbabel-plugin-syntax-typescript

Enable TypeScript syntax for Babel. Set the grammar for the file being parsed.

```js
import ts from "vbabel-plugin-syntax-typescript";
import { parseSync } from "@babel/core";

const ast = parseSync("const view: View = <Card />", {
  plugins: [[ts, { isTSX: true }]],
});
```

CommonJS callers use `require("vbabel-plugin-syntax-typescript").default`. Use `isTSX` for JSX in typed files, `dts` for ambient declarations, and `disallowAmbiguousJSXLike` for the angle-bracket restrictions used in `.mts` and `.cts`. The preset or caller selects these options. The plugin leaves type checking and code generation to other tools.

Babel uses the first TypeScript entry. Appending a second one can silently ignore settings for the current file. This implementation folds explicit options into the first effective settings, including explicit `false`, without mutating the supplied tuple. It removes conflicting Flow and JSX modes, enables JSX only for TSX, and keeps one copy of each required syntax flag.

[Caller checks](../../scripts/babel-syntax-conformance#typescript) cover the 7.29.7 syntax plugin, transform and preset in the Babel 7 tooling graph. [Benchmarks](bench/results) measure parser setup and a small TSX parse.
