# vrope-sequence

Independent persistent sequences targeting **rope-sequence 1.3.4**, with zero
runtime dependencies. Verified with ProseMirror History **1.5.3** and
vprosemirror-history **1.5.3** in the Tiptap 3.35.3 editor stack.

```js
import RopeSequence from "vrope-sequence";
const first = RopeSequence.from([1, 2, 3]);
const next = first.append([4]).slice(1);
next.flatten(); // [2, 3, 4]; first still contains [1, 2, 3]
```

Supports `from`, `empty`, `length`, `append`, `prepend`, `slice`, `get`, `forEach`,
`map` and `flatten`. Reverse iteration starts at `from - 1` and ends at `to`;
returning exactly `false` stops `forEach`. Whole slices, existing sequences and
empty appends/prepends preserve identity. Out-of-range `get` returns `undefined`.

## Implementation and differences

A private AVL tree shares unchanged branches and uses leaves of at most 128
entries. Appends and slices copy bounded leaf data and the affected tree path.
`flatten()` writes one output array, avoiding intermediate concatenated arrays.
Short array appends that fit in a leaf copy directly into private storage
without constructing a temporary sequence. No upstream implementation is shipped.

Input arrays and flattened results are detached from storage. Upstream shares
these arrays, so mutating one can change an existing sequence. Element objects
retain their identity: this is not a deep clone. Input copying ignores custom
`slice` methods and species constructors so they cannot return shared storage. Internal tree fields are private;
upstream's undocumented `.left`, `.right`, `.values` and `.depth` are not exposed.
`length` and the shared `empty` reference are read-only.

Fractional/NaN boundaries throw. `slice` clamps integer or infinite bounds to the
sequence; `forEach`/`map` require bounds within it. Invalid iteration bounds are
rejected rather than exposing undefined values or shape-dependent behavior.
`from` accepts arrays, local sequences, `null` or no argument. Declarations include
`flatten` and the possible `undefined` result of `get`.

## Verification

The [conformance suite](../../scripts/rope-sequence-conformance/README.md)
runs the upstream tests with a fixed seed, compares 6,000 persistent edits
against array and upstream results, and checks a 30,000-item alternating
build. Additional tests cover branching around the 128-entry leaf boundary
and mutation of the caller's arrays.

For each History implementation, swapping only the sequence produced 433
matching snapshots of the document, selection and undo/redo depths. The
checks cover grouping, depth limits, untracked changes and redo invalidation
on Node, Bun and in a browser. Packed consumers check fresh and frozen
installs, CJS and ESM identity and TypeScript 7 declarations. The
[editable host](../../scripts/tiptap-host-conformance/README.md) also
exercises both history stacks with the other VPM editor packages.

## Performance

The [measurements](bench/results/README.md) isolate each implementation
in its own process. Flattening 16,384 entries took 66% less time on Node
and 77% less on Bun. Copying a 32-entry input to protect saved versions
took 35 ns versus 6 ns on Node and 42 ns versus 3 ns on Bun. Appending a
single record to 99 entries took 163 ns versus 112 ns on Node and 164 ns
versus 97 ns on Bun.

Neither the 32-edit undo scenario nor the grouped typing scenario showed
a consistent difference beyond control variation for either History
implementation. The report includes all pairs, including the 24.6% higher
median paired time for grouped typing in vprosemirror-history on Node.
