# vtiptap-extension-code-block

Use a literal code block in the SimpleEditor toolbar. The saved document keeps
its line breaks, spaces and optional language. The HTML output is a `pre`
containing `code`, with a `language-…` class when a language is set.

```ts
import StarterKit from "@tiptap/starter-kit"
import { CodeBlock } from "vtiptap-extension-code-block"

const extensions = [StarterKit.configure({ codeBlock: false }), CodeBlock]
```

Share Core and ProseMirror with the host. The baseline is Tiptap 3.35.3.
Use the toolbar's `toggleNode("codeBlock", "paragraph")` or the dedicated
`setCodeBlock` and `toggleCodeBlock` commands. The inline Code mark is separate.

Ctrl/Cmd+Alt+C toggles the block. Three backticks or tildes followed by a
space start one, optionally with a lowercase language after the fence. Three
Enters leave it. The arrow keys can exit at the document edges. Tab indentation
is off by default. When enabled, clearing a selection of just spaces works
even when nothing remains.

Pasting text with VS Code's language metadata inserts a code block. Malformed
metadata falls through to normal paste. Both this and the empty outdent case
can throw on 3.35.3. The checks cover HTML and JSON. Markdown document
conversion and syntax highlighting are outside this package's scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
