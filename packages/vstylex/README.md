# vstylex

Runtime style composition for components already compiled by StyleX. Targets
`@stylexjs/stylex` 0.19.2 and checks the 0.18.3 path used by Astryx 0.1.2.
The only runtime dependency is [vstyleq](../vstyleq).

```ts
import { props, attrs } from "vstylex";
const base = { $$css: true, display: "flex", color: "blue" } as const;
const variables = { "--panelWidth": "12rem" };

props(base, variables);
// { className: "flex blue", style: { "--panelWidth": "12rem" } }
attrs(base, variables);
// { class: "flex blue", style: "--panelWidth:12rem" }
```

`props` returns React attributes. `attrs` converts ordinary property names to
CSS spelling and keeps the case of custom properties, following 0.19.2.
Use a framework or DOM APIs to set the attributes safely. The returned values
are not escaped HTML.

## Precompiled consumers

Resolve the exact `@stylexjs/stylex` runtime import in the published Astryx
components to the installed `vstylex/index.mjs` file. Continue loading the
component and theme stylesheets. Keep the StyleX compiler for source builds.
This package supplies no Babel transforms, dynamic CSS injector or source-style
compiler. The `defineMarker` declaration supports Astryx's exported types.
A runtime call to that macro raises an error.

See the [Astryx checks](../../scripts/stylex-conformance) and
[measurements](bench/results/README.md).
