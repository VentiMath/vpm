# Rope sequence conformance

The comparisons use rope-sequence 1.3.4, History 1.5.3, Model 1.26.0,
State 1.4.4 and Transform 1.14.0. Upstream test source and license are
verified by hash. Seed 42 makes its random slices reproducible.

```sh
npm --prefix scripts/rope-sequence-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/rope-sequence-conformance/run.cjs
node scripts/rope-sequence-conformance/archives.cjs
```

On Node 24 and Bun 1.5.0, the [caller loader](history.cjs) runs both
prosemirror-history and vprosemirror-history in separate module scopes.
Each uses the same pinned state and transform packages. For each history
implementation, [the scenario](scenario.cjs) swaps only the sequence and
compares 433 snapshots of the document, selection and undo/redo depths.
It checks both stacks and the VPM position maps for the expected sequence
class. Browser bundles repeat the same scenarios.

Six additional test groups cover 6,000 deterministic persistent edits,
detached input and output, strict iteration bounds, reverse scans and a
30,000-item alternating build. The history-specific tests extend and branch
snapshots on both sides of the 128-entry leaf boundary.

The archive checks exercise fresh and frozen installs with npm and Bun,
CJS and ESM identity, TypeScript 7 NodeNext and Bundler consumers without
ambient types, and browser bundles using the installed files.

The [editable host](../tiptap-host-conformance) checks the combined VPM
stack in Chrome. [Benchmarks](../../packages/vrope-sequence/bench/results/README.md)
isolate the sequence change within each history implementation and retain
all pairs, source hashes and controls.
