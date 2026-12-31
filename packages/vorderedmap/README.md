# vorderedmap

An independently written persistent string-key map matching the public API of
**orderedmap 2.1.1**. It preserves explicit key order while edits return a new
map. This is the small schema helper beneath ProseMirror and Tiptap, not the
unrelated sorted-tree package `@js-sdsl/ordered-map`.

```js
import OrderedMap from 'vorderedmap';

const nodes = OrderedMap.from({paragraph: {}, text: {}});
const extended = nodes.addBefore('paragraph', 'heading', {});
// extended: heading, paragraph, text. nodes is unchanged.
```

`from`, `get`, `update`, `remove`, `addToStart`, `addToEnd`, `addBefore`, `forEach`,
`prepend`, `append`, `subtract`, `toObject` and `size` are available. `from(null)`
and `from()` create empty maps; `from(existingMap)` returns that same instance.
Values retain their identity and are not cloned. `forEach` receives key, then
value. `addBefore` inserts before its anchor, or at the end when the anchor is
absent. Moving a key removes its earlier position. Incoming keys win in merges:
`prepend` places the incoming map first, and `append` places it last. Renaming
replaces any existing target key while retaining the source position among the
remaining entries.

## Improvements and deliberate differences

- Bulk merges and subtraction filter once using key membership, avoiding
  upstream's repeated removal, search and array copying.
- Maps with at least 32 entries build a private lookup index on first lookup.
  Smaller maps use compact sequential storage. Ordinary value-only updates can
  share the index; structural edits build their own when needed.
- Input records contribute only their own enumerable string keys. Inherited
  properties do not become schema entries, even if a getter deletes an upcoming key.
- `toObject()` keeps an ordinary Object prototype and preserves `__proto__` as
  an own data property, rather than invoking the legacy prototype setter.
- An explicitly empty `newKey` renames to the empty string. Upstream treats it
  as if no new name were supplied.
- Identical-value updates return the same instance (`Object.is` semantics).
  Internal sequences are private. Upstream's undocumented mutable `content` and
  `find` implementation fields are not supported; construct maps with `from`.

There are no runtime dependencies or peers. Node 24, Bun and modern browsers are
supported; no Node or DOM globals are needed. CJS and ESM share one class identity.
This is not a persistent balanced tree: ordinary edits still copy a sequence.

## SimpleEditor integration

The [Model 1.26.0 fixture](../../scripts/orderedmap-conformance) exercises
records with no prototype, using the registration order of SimpleEditor’s
15 node types and nine marks. Paragraph remains the default block, link has
the first mark rank and a nested task with multiple marks survives a JSON
round trip. The [browser check](../../scripts/tiptap-host-conformance/schema-order.cjs)
compares the live StarterKit schema in Tiptap 3.35.3 and verifies that each
compiled type still points to the correct spec.

The [contract tests](test/contracts.test.cjs) compare 4,000 deterministic
edits and preserved snapshots with orderedmap 2.1.1. Packed consumers cover
fresh and frozen npm and Bun installs, CJS and ESM identity, TypeScript 7
and an executed browser bundle.

## Measurements

In [isolated runs](bench/results/README.md), importing both SimpleEditor
records took 618 ns upstream and 821 ns in VPM on Node 24.22.1. The Bun 1.5.0
difference fell within control variation. Neither runtime showed a reliable
difference in full schema construction.

Repeated lookups on 128-entry maps took 74% less time on Node and 79% less
on Bun after indexing. Small inputs trade some speed for own-property
checks and private storage. Constructing a plain 16-entry map on Node took
219 ns against 70 ns upstream. See [provenance](PROVENANCE.json) for the
upstream reference and deliberate differences.
