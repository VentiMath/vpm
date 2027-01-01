# vtailwindcss-node

Compile Tailwind stylesheets from a Node or Bun build. The adapter resolves each
stylesheet from its importer, loads JavaScript plugins and reports watched
files. It targets the CSS build API of `@tailwindcss/node` 4.3.5.

```js
import { compile, optimize, toSourceMap } from "vtailwindcss-node";

const sheet = await compile('@import "tailwindcss";', {
  base: process.cwd(),
  from: "site.css",
  onDependency: file => console.log(file),
});
const css = sheet.build(["flex", "text-sm"]);
const output = optimize(css, {
  file: "site.css",
  minify: true,
  map: toSourceMap(sheet.buildSourceMap()).raw,
});
```

Install the **Tailwind CSS 4.3.5** and **Lightning CSS 1.33.0** peers. Tailwind
generates utilities. Lightning CSS lowers browser syntax and minifies.
The adapter uses [vsource-map-js](../vsource-map-js) to encode compiler
positions and [vmagic-string](../vmagic-string) with [vremapping](../vremapping)
to preserve the original locations through negated media queries.
When a build omits source maps, the adapter rewrites the CSS directly.
The [release measurements](bench/release) cover both paths.

The verified path includes CSS layers, theme tokens, custom variants,
typography, aspect ratios, a local ES module plugin, and repeated builds.
Local plugin identity follows file size and modification time. Restart after
changing dependencies imported by the plugin itself. Load only trusted project
plugins. This package does not sandbox JavaScript.

The scope excludes TypeScript config transpilation, transitive JS cache
invalidation, AST APIs and instrumentation. When URL rewriting is requested,
nested CSS with a relative asset URL raises an error so that the host can
resolve the asset explicitly.

[Build comparisons and archive tests](../../scripts/tailwind-build-conformance)
· [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
