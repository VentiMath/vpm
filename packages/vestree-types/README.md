# vestree-types

TypeScript declarations for the syntax nodes that Rollup plugin utilities accept. VentiMath loads the declarations through the SVG plugin in its Vite configuration. That caller imports only `BaseNode` from `estree`. Removing the ESTree declaration in a compiler probe broke the import.

`BaseNode` accepts plugin-specific tags. The binding types distinguish destructuring, rest elements, aliases and defaults so visitors can narrow on `type`. This package contains no parser or JavaScript. Its expression and program types cover the binding examples in the [tests](test), a subset of ESTree. Use a complete syntax model for general JavaScript transforms.

Map the TypeScript module `estree` to this package's `index.d.ts` when checking the existing plugin. Keep its runtime imports unchanged. The app baseline is `@types/estree` 1.0.8. The reference checks target 1.0.11.

[Checks](../../scripts/build-types-conformance#vestree-types) · [Benchmarks](bench) · [Provenance](PROVENANCE.json)
