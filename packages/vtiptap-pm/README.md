# vtiptap-pm

The ProseMirror import surface for VentiMath's SimpleEditor on Tiptap 3.35.3.
Use one host for the editor, its extensions, selection classes and history.

```ts
import { Plugin, PluginKey, TextSelection } from "vtiptap-pm/state";
import { Decoration, DecorationSet } from "vtiptap-pm/view";
import type { Node, NodeType } from "vtiptap-pm/model";
```

The gap and drop cursor paths use [vprosemirror-gapcursor](../vprosemirror-gapcursor)
and [vprosemirror-dropcursor](../vprosemirror-dropcursor). The rest of the
subpaths expose the shared ProseMirror modules directly. They are `commands`,
`history`, `keymap`, `model`, `schema-list`, `state`, `tables`, `transform` and
`view`. Core declarations use the table selection type. The editor has its
own input rules and never imports the optional changeset or inputrules paths.

The released host resolves prosemirror-view 1.46.0 and prosemirror-keymap
1.2.3. The [editable integration](../../scripts/tiptap-host-conformance/README.md)
tests the VPM [view](../vprosemirror-view) and [keymap](../vprosemirror-keymap)
together. They must share the host's model, transform and state instances.

## Integration

Install the package as `vtiptap-pm`. In Bun, override the `@tiptap/pm` peer
requested by core and extensions to the exact same archive. Include matching
VPM cursor pins. The [packed consumer checks](../../scripts/tiptap-host-conformance)
verify that both specifiers resolve to the same classes, including the gap
cursor registered for JSON. Do not import both cursor providers into one
selection registry. Keep the module format consistent within an editor.

A trial with the app's installed StarterKit passed the site typecheck and all
11 SimpleEditor tests. Selecting between two rules took 45% less time on
Node and 44% less on Bun. Plugin setup and mark/undo timings were inconclusive.
See the [isolated results](bench/results). These timings exclude rendering.
