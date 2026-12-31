# vprosemirror-commands

Independent editing commands targeting **prosemirror-commands 1.7.3**, as used by
VentiMath. The older 1.7.1 fixture remains a historical control.

```js
import {
  chainCommands,
  newlineInCode,
  splitBlock,
} from "vprosemirror-commands";

const enter = chainCommands(newlineInCode, splitBlock);
const available = enter(view.state); // Query without dispatching.
enter(view.state, view.dispatch, view);
```

## Scope and compatibility

Exports cover deletion, splitting, joining, lifting, wrapping, block types,
selection movement, mark toggling, command composition, automatic joining and
PC/Mac base keymaps. Mark options include whitespace, mixed selections and inline
atom content. Commands accept an optional view for directional textblock-boundary
checks; the browser view itself is a separate package.

The runtime dependencies are `vprosemirror-model` 1.26.0,
`vprosemirror-transform` 1.14.0 and `vprosemirror-state` 1.4.4. An editor must use one
coherent graph for these classes, including imports inside the view and plugins.
Installing the VPM packages alongside unmodified upstream class instances is not
a migration. State's optional `vprosemirror-view` peer supplies view types for
TypeScript consumers; commands do not import that runtime.

Backspace can unwrap a paragraph beside an isolated block. Delete preserves
the enclosing quote at that boundary. Removing a directly adjacent empty
paragraph selects the isolated block and preserves its contents.

The 1.7.2 split behavior resolves the editable position after selection deletion,
including deletion that removes a list wrapper. The accompanying transform fix
preserves a following list item's paragraph when deleting from a code block to
that paragraph's start. No application-level performance or security guarantee is
implied by replacing these commands.

## Verification

All **134 unchanged upstream tests** pass on Node 24 and Bun 1.5.0. Eight original
contract groups add 500 deterministic command sequences, cross-list deletion,
isolating boundaries, atom selection, view direction, mark options, capability
checks, command chaining and metadata-sensitive automatic joining.

The Tiptap 3.35.3 browser tests exercise shared commands through StarterKit
and the editable view. Thirteen historical Tiptap 2.11.7 snapshots match in
JSON, HTML and selection. They include history plus application-shaped link,
blurred-selection and trailing-node plugins. Fresh and frozen npm/Bun installs,
CJS/ESM identity, TypeScript 7 declarations and Chrome use the packed VPM closure.
See the [fixture](../../scripts/prosemirror-commands-conformance/README.md).

[Benchmarks](bench/results/README.md) use separate processes, balanced order and
identical-source controls. They measure command operations with their complete
model/transform/state dependencies, not this package in isolation or end-to-end
editor latency. All samples and inconclusive cases are retained.

This is source-package completion. Public release, VentiMath adoption, native
keyboard/IME acceptance and collaborative editing remain separate work.
