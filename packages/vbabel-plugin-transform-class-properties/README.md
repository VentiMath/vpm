# vbabel-plugin-transform-class-properties

Babel 7 plugin for public and private class fields in JavaScript and TypeScript tooling. The comparison target is `@babel/plugin-transform-class-properties` 7.29.7, used by jscodeshift.

```js
import { transformSync } from "@babel/core";
import fields from "vbabel-plugin-transform-class-properties";

const result = transformSync("class Counter { #n = 0; read = () => this.#n }", {
  plugins: [fields],
  sourceMaps: true,
});
```

The plugin enables both field syntaxes once and preserves existing parser options. The [class feature helper](../vbabel-helper-create-class-features-plugin) coordinates constructor assignments, class initialization and private access. The default defines own public fields. Pass `[fields, { loose: true }]` to use assignments for ordinary public fields. An inherited setter can then run when an instance is created.

For typed sources, run the TypeScript transform first. Private methods need a companion plugin with the same loose setting. The shared helper's limits apply, including decorators, private accessors and static blocks. The host supplies Babel core and its runtime helper builders.

[Caller checks](../../scripts/babel-members-conformance#properties) · [Benchmarks](bench/results)
