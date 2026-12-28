# vbabel-plugin-syntax-jsx

A Babel syntax plugin for JSX. Use the default export in a Babel plugin list.

```js
import jsx from "vbabel-plugin-syntax-jsx";
import { parseSync } from "@babel/core";

const ast = parseSync("const title = <Title />", { plugins: [jsx] });
```

CommonJS callers use `require("vbabel-plugin-syntax-jsx").default`. The plugin enables parsing only. Element lowering and the React runtime remain the caller's responsibility.

The implementation checks the parser list for JSX and TypeScript, including tuples. It preserves an existing JSX entry and lets TypeScript choose between TS and TSX. Unlike the 7.29.7 control, repeated setup leaves the list unchanged.

The target is the Babel 7 tooling graph around the TypeScript preset. Some source-analysis tools configure the parser directly and bypass Babel plugins. The [caller checks](../../scripts/babel-syntax-conformance#jsx) cover the pinned plugin and a second 7.29.17 control. [Benchmarks](bench/results) measure setup and a small JSX parse.
