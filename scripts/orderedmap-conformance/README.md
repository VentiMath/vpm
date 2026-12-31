# OrderedMap compatibility and caller checks

The development fixtures pin orderedmap 2.1.1 and ProseMirror Model 1.26.0.
The [editor schema](editor-spec.cjs) follows the order and shape of the
15 node types and nine marks in SimpleEditor. It omits UI-specific attributes,
parsers and node views. The [host browser checks](../tiptap-host-conformance)
also compare the live StarterKit schema and mark ordering in Tiptap 3.35.3.

```sh
npm --prefix scripts/orderedmap-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vorderedmap/test/*.test.cjs
bun test packages/vorderedmap/test/
node scripts/orderedmap-conformance/callers.cjs
bun scripts/orderedmap-conformance/callers.cjs
node scripts/orderedmap-conformance/archives.cjs
```

Seven contract groups include 4,000 deterministic differential edits. They
exercise immutable snapshots, collisions, cached lookups, empty-string renames,
prototype-named keys and deleted fields in getter-backed schema records.

[The caller loader](model.cjs) executes the pinned CommonJS model with only
its OrderedMap dependency supplied by the test. Six factory calls cover
schema defaults, extension order, immutable edits, marked task items, upload
nodes and document JSON round trips. Each variant gets its own module scope.

The archive checks run fresh and frozen npm and Bun installs, Node and Bun
contracts and callers, CJS and ESM identity, TypeScript 7 under NodeNext and
Bundler without ambient platform types and an executed browser bundle.

[Measurements](../../packages/vorderedmap/bench/results/README.md) include
the commands to reproduce the isolated process pairs and control runs.
