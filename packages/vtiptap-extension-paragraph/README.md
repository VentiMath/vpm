# vtiptap-extension-paragraph

A paragraph node for Tiptap 3.35.3. The workspace StarterKit registers it
by default. To customize a standalone copy, turn off the kit entry first.

```ts
import { StarterKit } from "vtiptap-starter-kit"
import { Paragraph } from "vtiptap-extension-paragraph"

const extensions = [
  StarterKit.configure({ paragraph: false }),
  Paragraph.configure({ HTMLAttributes: { class: "body" } })
]
```

Paragraph is the default block for empty documents and list items. The
editor can switch a heading back to a paragraph with `setParagraph()`,
`setNode("paragraph")` or Ctrl/Cmd+Alt+0. The node preserves text alignment
from Text Align and allows inline marks and breaks. The application owns
its trailing paragraph and silent loading policy.

Checks cover HTML and JSON, nested lists, the four heading buttons and
selection across blocks. Markdown conversion is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
