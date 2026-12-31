# vprosemirror-gapcursor

Caret placement between blocks for SimpleEditor on Tiptap 3.35.3.
The behavior reference is prosemirror-gapcursor 1.4.1.

```js
import { gapCursor } from "vprosemirror-gapcursor";

const plugin = gapCursor();
```

Use one selection provider per editor. This module registers the
`gapcursor` JSON type on the existing `@tiptap/pm` host. Replace the
corresponding host import in the editor bundle before enabling this
plugin. Loading both implementations into the same state registry would
register the same name twice. The public StarterKit still uses its original
provider.

The plugin handles arrow keys at block edges, pointer selection outside
selectable nodes, bookmark mapping, undo, redo and preparing a text block for
composition. Text movement within a paragraph stays with the editor.
The marker uses Tiptap's existing `.ProseMirror-gapcursor` styles and is
created in the owning document only when the view draws it.

The [contract](../../scripts/tiptap-marks-conformance/gapcursor-contract.cjs)
checks validity at every position in 343 generated documents and searches
from block boundaries. The internal search helper does not emulate raw
mid-text searches, which can jump across text in the reference.
[Chrome checks](../../scripts/tiptap-marks-conformance/gapcursor-browser.cjs)
cover native arrows, typing and history, plus a synthetic composition event.
Full IME sessions and standalone stylesheet distribution are outside this scope.

[Benchmarks](bench/results) cover plugin creation, selection and remapping.
