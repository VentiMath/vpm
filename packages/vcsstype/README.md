# vcsstype

A declaration-only package for the styles used by React, Emotion and Material in VentiMath. It targets the relevant APIs of `csstype` 3.2.4. VentiMath's current compiler baseline uses 3.2.3.

```ts
import type { Properties, PropertiesFallback } from "vcsstype";

const cell: Properties<number | string> = {
  textAlign: "center",
  fontWeight: 600,
  padding: "6px 12px",
  minHeight: 0
};
const panel: PropertiesFallback = { display: ["flex", "grid"] };
```

`Properties` has a closed set of names so misspellings remain errors. Pass a length type first and a time type second. By default the length type accepts strings and zero. React permits other numeric lengths. `PropertiesFallback` adds arrays, and `PropertiesHyphen` exposes CSS spelling including vendor prefixes. For custom properties, extend the style object with the specific variable names your component accepts.

The declarations cover standard, SVG and selected vendor properties, common pseudo-selectors, named theme values and font-face fields. They omit the full browser catalog, legacy extensions, comprehensive at-rule and selector definitions, editor documentation and Flow. Some properties accept arbitrary CSS strings, including custom expressions. Type checking does not validate CSS syntax.

To test a consumer that already imports `csstype`, install `vcsstype` under its own name and map the TypeScript path `csstype` to `./node_modules/vcsstype/index.d.ts` for that project. No runtime alias is required.

[Caller checks](../../scripts/build-types-conformance#vcsstype) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)
