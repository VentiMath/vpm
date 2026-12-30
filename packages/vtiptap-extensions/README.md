# vtiptap-extensions

Editor history, gap and drop cursors, and optional trailing blocks for
Tiptap 3.35.3. The workspace StarterKit registers all four. When an app
already appends its own paragraph, keep one owner of that behavior.

```ts
import StarterKit from "vtiptap-starter-kit"

const extensions = [
  StarterKit.configure({ trailingNode: false, undoRedo: { depth: 100 } }),
  // Register the application's own trailing node here.
]
```

Use `editor.can().undo()` and `editor.can().redo()` for toolbar state.
For a silent document import, set `emitUpdate: false` and mark the
transaction with `addToHistory: false`. For the optional built-in plugin,
`skipTrailingNodeMeta` skips one transaction. A missing target node or a
root that cannot accept another block leaves the document intact.

The application supplies Core and ProseMirror. Both entry points use the
host's history plugin, selection classes and cursor plugins. The scope
excludes character counters, placeholders, focus decoration and selection
decoration. SimpleEditor registers its own selection decoration.

[Checks](../../scripts/tiptap-marks-conformance) · [Benchmarks](bench/results) · [Provenance](PROVENANCE.json)
