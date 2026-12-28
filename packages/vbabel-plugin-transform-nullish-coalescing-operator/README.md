# vbabel-plugin-transform-nullish-coalescing-operator

Lower `??` in a Babel 7 plugin list. A fallback runs only for null and undefined. Zero, false, NaN and empty strings survive unchanged.

```js
import { transformSync } from "@babel/core";
import defaults from "vbabel-plugin-transform-nullish-coalescing-operator";

const result = transformSync("const title = row.title ?? 'New'", {
  plugins: [defaults],
});
```

CommonJS callers use `require("vbabel-plugin-transform-nullish-coalescing-operator").default`. The Babel host supplies the AST and scope APIs. The only package dependency is the VPM plugin declaration helper.

A chain of defaults can share a temporary because the first present value ends the search. Member reads, imported values and unbound global names are captured once. This includes globals such as `Map` that can be supplied by a host getter. Parameter defaults and class initializers keep their temporary local to each evaluation.

The `loose` option uses a single null comparison unless Babel sets `noDocumentAll` explicitly. The transform retains single reads under `pureGetters`. Pair it with [optional chaining](../vbabel-plugin-transform-optional-chaining) for `row?.title ?? fallback`. Logical assignment (`??=`) is a separate transform.

[Caller checks](../../scripts/babel-short-circuit-conformance#nullish) cover the 7.29.7 control and both plugin orders. [Measurements](bench/results) include fallback sequences and mixed defaults.
