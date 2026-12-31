# vtiptap-pm

The shared ProseMirror host for VentiMath's SimpleEditor on Tiptap 3.35.3.
The workspace candidate uses VPM for all ten subpaths. The published
[original host](https://github.com/VentiMath/vpm/releases/tag/vtiptap-react-3.35.3)
still uses the upstream engine with VPM cursors.

```ts
import { Plugin, PluginKey, TextSelection } from "vtiptap-pm/state";
import { Decoration, DecorationSet } from "vtiptap-pm/view";
import type { Node, NodeType } from "vtiptap-pm/model";
```

## Integration

Use this candidate together with [vtiptap-core](../vtiptap-core). Existing
extensions request the peer names `@tiptap/pm` and `@tiptap/core`. Bind those
to the same VPM builds. Model, state, transform, view and history resolve
directly by VPM name, without individual TypeScript or bundler aliases.
CommonJS and ESM share the selection registry. Two names for the PM facade
can use the same gap cursor without registering a selection twice.

The available paths are `commands`, `dropcursor`, `gapcursor`, `history`,
`keymap`, `model`, `schema-list`, `state`, `transform` and `view`.
SimpleEditor registers no table nodes or commands. Upstream Core's types
reference `@tiptap/pm/tables`. VPM Core has no such reference, so the
candidate omits that path and the prosemirror-tables dependency.
Consumers needing table selections must retain a table-capable host.

## Evidence

The [host checks](../../scripts/tiptap-host-conformance/README.md) cover
mixed imports, JSON selection restoration, typing, lists, formatting,
history, React uploads and teardown. Packed npm and Bun consumers check
both fresh and frozen installs and strict NodeNext and Bundler declarations.

[Isolated measurements](bench/results/README.md) compare the two PM stacks.
Selecting a gap took 26% less time on Node and 36% less on Bun. Starting
history and both cursors took 2.50 µs versus 1.43 µs on Node. On Bun, bold
and undo took 4.06 µs versus 3.41 µs. The other differences were inconclusive.
These operations exclude rendering.
