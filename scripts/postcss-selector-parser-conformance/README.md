# Selector parser checks

VentiMath loads Tailwind Typography 0.5.16 from `src/styles/index.css`.
The Help Center and documentation use `prose`, `prose-sm` and
`dark:prose-invert`. Typography separates common trailing pseudo-elements
from the rest of a selector before adding its scoping rules.

Run from the VPM repository root with Node 24 and Bun 1.4.4.

```sh
npm --prefix scripts/postcss-selector-parser-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vpostcss-selector-parser/test/*.test.cjs
bun test packages/vpostcss-selector-parser/test/*.test.cjs
node scripts/postcss-selector-parser-conformance/contract.cjs
bun scripts/postcss-selector-parser-conformance/contract.cjs
node scripts/postcss-selector-parser-conformance/archives.cjs
```

## What the comparison measures

Each worker runs an unchanged Typography plugin with one parser selected
through its process-local module cache. It records actual parse requests,
then removes the recording hook. The controls are PostCSS Selector Parser
6.0.10 and 7.2.1. Comparisons cover token types, values, attributes,
spacing, parent links, source offsets, the plugin's edited selector pairs
and the complete generated CSS. The 6.x selector containers lack offsets,
so those offsets are checked against 7.x separately.

With Tailwind CSS 4.1.4 the fixture exercises 350 calls for Typography
0.5.16 and 354 for 0.5.20. Each version parses 93 distinct selectors.
Another 1,512 generated cases compare trees and removals on both runtimes.

Set `VPM_STYLES_ROOT` to an installed application checkout for the
archive check to scan the real TypeScript, TSX and CSS under `src` and
compile the application stylesheet. On revision `70f97bab`, scanning
28,015 candidates produced 171,745 identical CSS bytes across all three
implementations. The test covers this stylesheet independently of Vite
bundling and minification.

Fresh and frozen npm and Bun installs exercise the package with CommonJS,
ESM and strict TypeScript. The comparison packages are test-only.

## Measurements

The [benchmark](../../packages/vpostcss-selector-parser/bench/results/README.md)
replays the exact 350 calls through Typography's original
`commonTrailingPseudos` against 6.0.10. Setup, capture and compilation
are outside timing. One case isolates moving a shared list marker and
another parses a compound selector with nested functions.

The first Node controls varied by as much as 79% on the full pass and
121% on the marker case. The [repeat run](../../packages/vpostcss-selector-parser/bench/results/node-recheck.json)
started with VPM first and kept the same balanced process design. The
full pass used 85.7% less time with 7.3% control variation. To repeat it,
set `BENCH_FIRST=vpm` and `OUTPUT` to a new file when running the Node
benchmark.
