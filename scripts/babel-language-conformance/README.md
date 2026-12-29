# JavaScript build tools

Install the pinned Babel 8.1.9 controls with `npm ci --ignore-scripts` here. The runtime packages do not import these controls.

## Parser

Run `node parser.cjs` and `bun parser.cjs`. The public fixtures compare 3,311 node signatures across 111 modules with [vbabel-parser](../../packages/vbabel-parser). They exercise bindings, template paths, TS wrappers, JSX, optional chains and exact offsets. A separate generic-arrow test uses the reference TypeScript result when the reference's combined JSX mode rejects the same input.

In a local application audit, both source readers produced matching results for 87 requests across 18 command files and 140 writes across 133 files selected by the Firestore scan. The reference needed TypeScript-only mode for three plain TypeScript files with generic arrows. These aggregate results are separate from the public fixtures. The [benchmark](../../packages/vbabel-parser/bench/results) times parsing with source locations on synthetic modules and verifies the resulting node spans outside timing.
