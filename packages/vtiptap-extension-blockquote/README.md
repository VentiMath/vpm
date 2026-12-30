# vtiptap-extension-blockquote

Wrap one or more editor blocks in a quotation, keeping their inline marks,
lists and paragraph boundaries. The saved node is `blockquote` in both HTML and
JSON. Tested with Tiptap 3.35.3 and a shared Core.

```ts
import StarterKit from "@tiptap/starter-kit"
import { Blockquote } from "vtiptap-extension-blockquote"

const extensions = [StarterKit.configure({ blockquote: false }), Blockquote]
```

The toolbar uses `can().toggleWrap("blockquote")` and
`chain().focus().toggleWrap("blockquote").run()`. The dedicated commands are
`setBlockquote`, `toggleBlockquote` and `unsetBlockquote`. Press Ctrl/Cmd+Shift+B
or type `>` followed by a space at the start of a paragraph.

Backspace at the start of a later paragraph lifts that paragraph from the
quote. Its neighbors remain quoted. The host handles selections, the first
paragraph and list-item editing. Markdown document conversion is out of scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
