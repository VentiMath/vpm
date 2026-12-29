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

## Tailwind CSS edits

Install the separate, pinned control and run the checks at the workspace root.

```sh
npm --prefix scripts/build-edits-conformance/tailwind ci --ignore-scripts
node --test packages/vmagic-string/test/*.test.cjs
bun test packages/vmagic-string/test/*.test.cjs
node scripts/build-edits-conformance/tailwind/contract.cjs
bun scripts/build-edits-conformance/tailwind/contract.cjs
node scripts/testing-library-conformance/leaf-archives.cjs vmagic-string scripts/build-edits-conformance/tailwind/contract.cjs
```

The control runs the unchanged CommonJS optimizer from `@tailwindcss/node`
4.3.5 twice, substituting only its `magic-string` import. Twenty-four
combinations cover minification and input maps, including six that require
a rewritten map to be composed with the original. Tests compare the complete
CSS and map, then check 744 direct map cases against 1.5.4 across three
resolutions. Those cases include non-BMP characters, mixed line endings,
adjacent matches and multiline replacements.

The [editor benchmarks](../../packages/vmagic-string/bench/results)
measure 4,000 unchanged rules, 40 replacements across 4,000 rules, boundary
maps on 100 rules, and the actual optimizer on 12 rules with an input map.
