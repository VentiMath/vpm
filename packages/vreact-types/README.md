# vreact-types

TypeScript declarations for VentiMath's React 19.3 web components. The compiler comparisons use `@types/react` 19.3.4. The application baseline uses 19.3.0 with React 19.3.1.

```tsx
import type { ComponentPropsWithoutRef } from "vreact-types";

type ScoreProps = ComponentPropsWithoutRef<"button"> & { score: number };

export function Score({ score, ...button }: ScoreProps) {
  return <button {...button}>{score}</button>;
}
```

The declarations cover component and context types, state and effect hooks, forwarded refs and cleanup, lazy loading, Suspense, browser events, and JSX in production and development modes. HTML and SVG targets come from TypeScript's DOM maps. Style objects use [vcsstype](../vcsstype).

Keep the React runtime installed. For type resolution only, map `react`, `react/jsx-runtime` and `react/jsx-dev-runtime` to this package's `index.d.ts`, `jsx-runtime.d.ts` and `jsx-dev-runtime.d.ts`. Use one React namespace across the whole project. Check the compiler's file list for duplicate ambient React declarations, particularly when dependencies request `@types/react` directly.

The scope is the browser application. It requires the DOM library. Uncommon element attributes, older aliases, experimental channels, React Native, server component internals and full upstream type equivalence are outside the tested contract.

[Caller checks](../../scripts/react-types-conformance#vreact-types) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)
