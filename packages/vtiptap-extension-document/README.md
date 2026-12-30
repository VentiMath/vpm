# vtiptap-extension-document

Provides the root node for HTML and JSON editing with Tiptap 3.35.3.
The root is named `doc` in saved JSON. It holds one or more blocks.
An empty editor gets its first block from the schema, normally a paragraph.
Text must be inside a block. The root adds no HTML wrapper.

The workspace StarterKit already includes Document. To supply your own
root rule, disable that entry before registering the replacement.

```ts
import { Document } from "vtiptap-extension-document"
import StarterKit from "vtiptap-starter-kit"

const extensions = [
  StarterKit.configure({ document: false }),
  Document.extend({ content: "heading block*" })
]
```

Use the editor's checked schema operations to validate stored JSON.
For a silent load outside the undo history, combine `emitUpdate: false`
with the transaction metadata `addToHistory: false`. The host controls
history and trailing paragraphs. Markdown conversion is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
