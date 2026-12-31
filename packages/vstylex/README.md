# vstylex

Runtime style composition for components already compiled by StyleX. Targets
`@stylexjs/stylex` 0.19.2 with precompiled Astryx 0.7.36 components.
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
components to one installed copy of `vstylex`. When Astryx is the only caller,
a [Bun peer override](../../scripts/stylex-conformance#using-the-pair-with-bun)
is sufficient. Keep the component and theme stylesheets and the compiler for
source builds. The declarations preserve the identity of variable groups and
support numeric variables in compiled press-state styles.
This package supplies no Babel transforms, dynamic CSS injector or source-style
compiler. The `defineMarker` declaration supports Astryx's exported types.
A runtime call to that macro raises an error.

See the [Astryx checks](../../scripts/stylex-conformance) and
[measurements](bench/results/README.md).
