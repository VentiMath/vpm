# Build tool checks

## ESTree traversal

Install the controls with `npm ci --prefix scripts/build-edits-conformance --ignore-scripts`.
Run the following from the workspace root.

```sh
node --test packages/vestree-walker/test/*.test.cjs
bun test packages/vestree-walker/test/*.test.cjs
node scripts/build-edits-conformance/walker.cjs
bun scripts/build-edits-conformance/walker.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vestree-walker scripts/build-edits-conformance/walker.cjs
```

The fixture loads the unchanged CommonJS build of @rollup/pluginutils
5.3.0 with each walker supplied at its import boundary. Its SVG filter
does not walk nodes. A separate call to `attachScopes` does, with nested
blocks, destructuring, rest, defaults and var hoisting. The comparisons
also check 256 generated trees in each mode against versions 2.0.2 and
3.0.3, comparing callback order, arguments and the mutated tree.

The [walker measurements](../../packages/vestree-walker/bench/results)
use 3.0.3. The scope workload includes building a fresh AST on each side
because Rollup writes scopes to its argument.
