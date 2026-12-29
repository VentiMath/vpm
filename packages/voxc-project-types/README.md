# voxc-project-types

Type-only declarations for the syntax trees Rolldown exposes in Vite builds. The package targets the application-facing surface of `@oxc-project/types` 0.165.1. Rolldown 1.6.0 pins 0.164.0. The application check used that pin as its baseline.

```ts
import type { Program } from "voxc-project-types";

export function dependencies(tree: Program) {
  return tree.body.flatMap(node =>
    node.type === "ImportDeclaration" ? [node.source.value] : []
  );
}
```

The types describe program statements, module edges, expressions, bindings, classes, JSX and TypeScript nodes. Checking `computed` narrows member access. Checking `expression` narrows an arrow body to an expression or a block. JavaScript trees can omit TypeScript-specific fields.

The package supplies all 175 names referenced by Rolldown's visitor declarations. It contains no parser, traversal code or runtime exports. The contract is the build tool's parser and visitor usage. Helper aliases for unrelated tools, every Oxc extension and exact equality of all fields across parser versions are outside that scope.

For an isolated integration, install the package under its own name and direct TypeScript's `@oxc-project/types` path to `./node_modules/voxc-project-types/index.d.ts`. Verify the compiler's file list when another package pins a nested copy.

[Caller checks](../../scripts/build-types-conformance#voxc-project-types) · [Compiler measurements](bench) · [Provenance](PROVENANCE.json)
