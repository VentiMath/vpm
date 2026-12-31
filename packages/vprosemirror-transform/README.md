# vprosemirror-transform

Independent rich-text edit steps and position mapping targeting
**prosemirror-transform 1.14.0**. Its runtime dependency is
`vprosemirror-model` 1.26.0.

```js
const {Transform} = require('vprosemirror-transform');
const edit = new Transform(document).insert(3, document.type.schema.text('hello'));
const newCursor = edit.mapping.map(oldCursor);
const undo = edit.steps[0].invert(edit.docs[0]);
```

## Implementation and compatibility

The runtime is independently written. Edits retain persistent document subtrees;
paste fitting processes boundary events against the schema's content automata.
Wrapping, filler content and surviving suffixes are fitted without copying the
upstream runtime. Step maps track changed token ranges and recover positions
through mirrored edits. Mapping slices use copy-on-write arrays.

Exports cover `Transform`, `Step`, `StepResult`, `StepMap`, `Mapping`, `MapResult`,
replacement, mark, node-mark and attribute steps, and the public split, join,
lift, wrapping, insertion, drop and replacement helpers. CommonJS and ESM share
class identity. JSON steps include current upstream's composite mark inverses:
undo restores formatting that existed before a potentially overlapping edit.

Use `step.touchedMap()` to inspect formatting and attribute changes, and
`getMap()` to move a selection. `StepMap.compose` merges overlapping edits in
their intermediate coordinates. Keep the original mapping for precise cursor
recovery. Sliced history only retains mirror pairs inside its active window.
Invalid attributes now return a failed step result without updating history.

The Tiptap 3.35.3 SimpleEditor check uses one physical copy of the model.
Resolve both model names to that module in TypeScript, Bun and the bundler.
Installing the same archive twice under different names can split class identity.
The editor checks include nested list edits and horizontal rules before headings.
Arbitrary open slices in custom isolating schemas remain outside this coverage.

Deliberate differences: serialized step positions must be nonnegative safe
integers, and step registration uses a `Map` rather than inherited object keys.
Join discovery rejects an incompatible empty textblock after a container;
upstream can report that boundary as joinable even though its own join throws.
Error-message wording is not guaranteed. Objects follow ProseMirror's immutable
contract; callers must not mutate document content, map ranges or schema specs.
The supported development runtimes are Node 24 and Bun 1.5.0.

## Verification and scope

[Conformance fixtures](../../scripts/prosemirror-transform-conformance/README.md)
retain 248 upstream tests unchanged, including deterministic runs of their
randomized inversion checks. Original tests compare 3,000 editor operations,
selection mapping, undo, mirrored rebasing, composite mark JSON and 18 cross-list
deletion cases against the current baseline. Another 64 mixed-depth list cases
check compatible list joins, preserved nesting, insertion positions and undo,
including empty text tails and UTF-16 surrogate pairs. Real Tiptap extension/command
fixtures compare thirteen JSON, HTML and selection snapshots against 1.14.0 and the legacy
1.11.0 control. Packed npm/Bun installs, TypeScript 7 consumers and Chrome run
against the complete VPM transform/model/ordered-map closure.

[Core measurements](bench/results/README.md) and a separate
[closed-block paste measurement](bench/fitting-results/README.md) use isolated
processes, balanced order and identical-source controls. They measure individual
operations and the model closure, not an editor-wide speedup. The final reports
retain the faster, slower and inconclusive cases on both runtimes, including
Bun mapping and wrap/lift overhead. All raw samples and source hashes are kept.
The cross-list deletion path closes surviving ancestors with a validated edit
step before falling back to general fitting; it preserves the schema checks.

The saved cross-list text replacement joins compatible surviving list shells
without flattening nested lists. Its empty trailing text gap retains the insertion
cursor before reconstructed closing shells. Both document and actual editor selection
are checked through the list-package caller and packed browser fixtures.

Range deletion now distinguishes a shared container from matching boundary
offsets in different containers. A selection ending at the start of an empty
paragraph preserves that paragraph and its cursor position. The saved regression
and 96 list/heading/nesting/direction cases check document, selection and undo.

After joining textblocks, fitting now retains carried list wrappers until their
original ancestor boundary can accept them. The saved nested deletion and 192
variants with empty/nonempty text tails match document, cursor and undo, including
mixed list types, marks, Unicode, nesting and both selection directions.

Cursor mapping now anchors the preserved text tail at its source boundary,
including an empty tail exactly at the replacement end. It does not select an
earlier equal substring when inserted text repeats. Both saved cases and 256
additional replacements check document, cursor and undo with marks, Unicode,
nesting and both selection directions.

Structural suffixes now join at their original depth, rather than a deeper
container with compatible content. The saved two-list case and 256 mixed-list,
marked-tail, Unicode, nesting and direction variants match document, cursor and
undo.

The saved deep deletion from 3 to 42 now preserves its right-hand ancestor chain and places the cursor at 19, matching upstream. Another 64 variants cover list types, empty/nonempty endpoints, Unicode, nesting, selection direction and undo. Partial-text joins retain their prior behavior. The unrestricted mixed-command deletion surface remains a separate editor acceptance requirement; this repair does not claim full EditorView parity. Fitting now rejects impossible open-depth candidates before constructing model errors, reuses immutable completed fillers, and copies validated source-node attributes. Viable candidates still undergo schema and mark validation. The deep-list fixture now measures 7.3 μs on Node and 8.1 μs on Bun, versus upstream 5.6 μs and 4.2 μs: 31% and 94% more time remain. This bounded optimization does not establish an editor-wide speedup. A public release and VentiMath adoption are separate.
Native IME, system clipboard, browser input handling and collaborative-server integration belong to the editor cutover.
All ProseMirror callers must resolve the same model and transform instances.
