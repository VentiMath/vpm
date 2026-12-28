# vbabel-plugin-transform-optional-chaining

A Babel 7 transform for optional properties, computed keys and calls. Supply the default export in the plugin list.

```js
import { transformSync } from "@babel/core";
import optional from "vbabel-plugin-transform-optional-chaining";

const result = transformSync("const id = row?.read?.()", {
  plugins: [optional],
});
```

CommonJS uses `require("vbabel-plugin-transform-optional-chaining").default`. The host supplies Babel's types and scopes. The two runtime dependencies are VPM helpers.

The transform tests for null and undefined before evaluating the next key or argument. It saves method receivers and uses the standard Reflect intrinsic for optional method calls, with a fallback when Reflect is locally bound. A grouped outer call or tag remains unconditional. These choices preserve native behavior when a method shadows `call` or `bind`, when a grouped tag needs its receiver and when arguments run before a non-callable value throws.

The `loose` option selects a single null comparison unless the host sets `noDocumentAll` explicitly. Getters stay single-read even under `pureGetters`. Use a TypeScript transform to remove type annotations. The supported entry is the Babel plugin used by jscodeshift. Standalone internal AST utilities and optional assignment syntax are outside this scope.

[Caller checks](../../scripts/babel-short-circuit-conformance#optional) cover Babel 7.29.0 with the 7.29.7 control plugin. [Benchmarks](bench/results) measure compilation on a pre-parsed input.
