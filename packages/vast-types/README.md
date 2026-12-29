# vast-types

Syntax tree operations for Recast 0.23.12 and the TSX code migrations in Astryx CLI 0.1.2. Targets the part of `ast-types` 0.16.1 called through jscodeshift 17.3.0. No runtime dependencies.

```js
const { builders: b, visit } = require("vast-types");
const tag = b.jsxOpeningElement(b.jsxIdentifier("Badge"), [
  b.jsxAttribute(b.jsxIdentifier("density"), b.stringLiteral("compact")),
], true);
visit(tag, {
  visitJSXAttribute(path) {
    if (path.node.name.name === "density") path.node.name.name = "size";
    return false;
  },
});
```

## Supported operations

- Construct JS, JSX, import and selected TypeScript nodes with 52 builders, including their `.from` forms. Named-type checks identify syntax families by tag.
- Visit syntax children without traversing token streams or source locations. Replace, insert and prune nodes while keeping paths to surviving siblings stable.
- Find bindings for imports, variables, parameters and destructuring. Editing through a path invalidates cached bindings on its ancestors. For direct mutations of the underlying object, call `scope.scan(true)` to refresh an existing scope.
- Compare syntax while ignoring locations. The caller provides parsing and printing.

An upstream scope can still return a previous binding after a path replaces a declaration's identifier. The [comparison](../../scripts/pirates-conformance#ast-types) checks both lookups before rescanning. VPM returns the new name immediately.

This is a scoped implementation. It omits upstream's schema plugin system, exhaustive deep validation, much of the builder catalog, and general-purpose language analysis. Only the documented codemod path has integration coverage. Keep other consumers on their own dependency until separately verified.

[Comparison results](bench/results) · [Provenance](PROVENANCE.json)
