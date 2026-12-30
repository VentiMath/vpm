# vtiptap-extension-horizontal-rule

A divider for Tiptap 3.35.3. Share Core and ProseMirror with the host editor.
Disable the StarterKit registration before adding this node.

```ts
import StarterKit from "@tiptap/starter-kit"
import { HorizontalRule } from "vtiptap-extension-horizontal-rule"

const extensions = [
  StarterKit.configure({ horizontalRule: false }),
  HorizontalRule
]
```

SimpleEditor stores a divider before an aligned heading. The HTML is `<hr>`
and the JSON node is `horizontalRule`. Loading the document preserves its
neighbors. The application manages its own trailing paragraph.

Type `---` on a new line or use three asterisks or underscores followed by
a space. The hyphen shortcut also works when Typography has already converted
the first two hyphens to an em dash.

`editor.commands.setHorizontalRule()` splits text at the cursor, replaces
selected text or inserts after a selected node. When the divider comes last,
the command adds a paragraph so typing can continue. Configure `nextNodeType`
to request another text block. If that type is unavailable or cannot take
text, the command uses the parent schema's default text block where possible.
The tested scope is HTML and JSON editing, excluding Markdown file conversion.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
