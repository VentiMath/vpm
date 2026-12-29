# JavaScript build tools

Install the pinned Babel 8.1.9 controls with `npm ci --ignore-scripts` here. The runtime packages do not import these controls.

## Parser

Run `node parser.cjs` and `bun parser.cjs`. The public fixtures compare 3,311 node signatures across 111 modules with [vbabel-parser](../../packages/vbabel-parser). They exercise bindings, template paths, TS wrappers, JSX, optional chains and exact offsets. A separate generic-arrow test uses the reference TypeScript result when the reference's combined JSX mode rejects the same input.

A follow-up check forced parsing of all 3,002 application files, including tests and declarations normally skipped by the database reader. Both parsers accepted all files with TypeScript and JSX enabled. The readers agreed on 476 collection references, 141 writes and 87 CLI operations. Public regression tests cover class fields, ambient declarations, overloads, type predicates and tagged templates. The generator checks reparse printed examples with the reference parser.

In an earlier local application audit, both source readers produced matching results for 87 requests across 18 command files and 140 writes across 133 files selected by the Firestore scan. The reference needed TypeScript-only mode for three plain TypeScript files with generic arrows. These aggregate results are separate from the public fixtures. The [benchmark](../../packages/vbabel-parser/bench/results) times parsing with source locations on synthetic modules and verifies the resulting node spans outside timing.

## Generator

Run `node generator.cjs` and `bun generator.cjs`. The [generator](../../packages/vbabel-generator) suite reparses 16 example modules with two input parsers and two output layouts. It checks grouping on 288 programmatically constructed binary expressions, traces a renamed identifier through two maps and runs an unchanged Babel Core 8.1.9 with the generator, then with the parser and generator together.

The separate local audit regenerated the same 151 application modules from each parser and compared reparsed program trees. All matched after excluding positions, raw spellings and comments. The [public benchmarks](../../packages/vbabel-generator/bench/results) use synthetic inputs with the same prebuilt Babel trees on each side. The typed write case requests and reads the encoded map. Installation, parsing and verification are outside timing.

## Traverse

Run `node traverse.cjs` and `bun traverse.cjs`. Eleven modules compare visitor order, bindings and references against Babel 8.1.8. An isolated copy of Core 8.1.9 loads [vbabel-traverse](../../packages/vbabel-traverse) and runs [Fast Refresh](../../packages/vreact-refresh). Generated code and maps must match the same plugin with the reference traversal. Cases include indirect hooks, nested wrappers and name collisions.

A separate local Node check compared generated code across 1,044 application TSX modules with each of two plugins, VPM Fast Refresh and react-refresh 0.19.0. For each plugin the outputs matched when changing traversal alone. The [measurements](../../packages/vbabel-traverse/bench/results) count calls, references and bindings. Fresh-tree cases include the same parser on both sides. Repeated traversal uses a pre-parsed module with warm scope and path caches.

## Helpers

Run `node helpers.cjs` and `bun helpers.cjs`. The tests build external bundles using unchanged Babel Core 8.1.9. For the 31 supported [helpers](../../packages/vbabel-helpers), 88 observations compare compiled behavior against @babel/helpers 8.1.8, including private brands, descriptor copying, symbols, namespace identity and inherited receivers. A second pass installs VPM traversal alongside the helpers. The VPM class plugin then exercises private methods through `Scope.buildUndefinedNode`, an operation missing on the reference 8.1.8 traversal. Both passes check class fields, computed keys, collisions and import helper deduplication.

The local React refresh pass requested no helpers. A separate class-transform probe requested `defineProperty` seven times across four application TSX modules. The [benchmarks](../../packages/vbabel-helpers/bench/results) time warm generation of fresh statements and their dependencies for one public field, private-field operations and two import modes. Printing and executing each result are validation steps outside timing.

## Core

Run `node core.cjs` and `bun core.cjs`. [vbabel-core](../../packages/vbabel-core) runs 12 synthetic modules through Fast Refresh. The reference parser compares generated trees with positions, raw spellings and comments excluded. Checks also cover source positions after renaming, input trees, four class executions and a disposable CommonJS worker using the VPM registration hook with an explicit compiler peer.

A separate local audit compared Fast Refresh output trees from Core 8.1.9 and VPM for 1,044 non-test TSX modules on Node and Bun. All matched with the same VPM refresh plugin. On Node, 51 Astryx CLI migration modules retained their syntax trees after a no-op visitor. These are source comparisons. They do not measure the speed of a site build. The [isolated measurements](../../packages/vbabel-core/bench/results) time the programmatic transforms on synthetic fixtures with the same inputs, options and plugins.
