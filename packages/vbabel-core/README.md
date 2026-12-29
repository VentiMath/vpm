# vbabel-core

Programmatic JavaScript and TypeScript transforms for application tooling. The API target is @babel/core 8.1.9. Parsing, traversal, helper generation and printing use VPM packages.

```js
import { transformSync } from "vbabel-core";
import refresh from "vreact-refresh/babel";

const result = transformSync(source, {
  filename: "Panel.tsx",
  configFile: false,
  babelrc: false,
  parserOpts: { plugins: ["typescript", "jsx"] },
  plugins: [[refresh, { skipEnvCheck: true }]],
  sourceMaps: true,
});
```

## Scope

Pass plugins and presets as functions or objects. Visitors share file state, scopes and helper declarations. Factories and lifecycle hooks can be asynchronous on the async and callback entries. Visitor callbacks and parser and generator overrides run synchronously. Options include filename filters, environment overrides, explicit targets, assumptions, AST cloning and inline or separate source maps. The program and function directive prologues stay ahead of injected declarations.

The application checks cover migration visitors, the CommonJS transform hook, class fields, React Fast Refresh instrumentation and map lookups. Vite 8 uses its own JSX engine. The public methods follow Babel 8's callback convention alongside named Sync and Async forms. Plugins pinned to a Babel 7 API need migration before use.

Use explicit options. Filesystem config discovery, named plugin resolution, separate preset passes, persistent plugin caching and full Babel proposal support are outside scope. The source reader and printer have [grammar](../vbabel-parser) and [formatting](../vbabel-generator) limits. Structural TypeScript fragments can be opaque. Code generation may move comments. External helper output supports `var` and `module` with the [documented helper catalog](../vbabel-helpers).

[Caller checks](../../scripts/babel-language-conformance#core) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
