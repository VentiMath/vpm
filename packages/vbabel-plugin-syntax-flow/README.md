# vbabel-plugin-syntax-flow

Enables Flow syntax in Babel's JavaScript parser for transform modules loaded by jscodeshift. Targets `@babel/plugin-syntax-flow` 7.29.7. Babel still owns parsing and code generation.

```js
const { parseSync } = require("@babel/core");
const flow = require("vbabel-plugin-syntax-flow").default;
const file = parseSync("run<T>(input)", { plugins: [[flow, { all: true }]] });
```

The plugin forwards `all` and `enums` to the parser, keeps JSX, and defers to an existing TypeScript parser. It does not remove annotations. When another plugin has already enabled Flow, Babel reads the first entry. Appending a second tuple can silently ignore an explicit `all` setting. VPM updates the effective entry, leaving shared option objects untouched.

[Caller checks](../../scripts/pirates-conformance#babel-plugin-syntax-flow) · [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
