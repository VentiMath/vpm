# vtiptap-extension-bold

Adds bold formatting to a Tiptap editor. The VentiMath example uses the
toolbar to check `editor.can().toggleMark("bold")`, apply the mark with
`editor.chain().focus().toggleMark("bold").run()` and read `editor.isActive("bold")`.

```ts
import StarterKit from "@tiptap/starter-kit"
import { Bold } from "vtiptap-extension-bold"

const extensions = [StarterKit.configure({ bold: false }), Bold]
```

Register Bold once. When replacing the module inside StarterKit through
a bundler, leave StarterKit's own registration enabled and omit the extra
entry. Use one shared Tiptap Core.

Ctrl/Cmd+B, `setBold`, `toggleBold` and `unsetBold` use the host's mark
commands. Type or paste `**proof**` or `__proof__` at a word boundary.
The parser accepts `strong`, legacy `b` and CSS bold weights. A nested
`font-weight: 400` clears bold while preserving other marks. Saved HTML
uses `strong` and saved JSON uses `bold`.

Checked with the app’s 2.27.2 mark and Core under StarterKit 2.11.7 and
with 3.35.3. The scope is editor input, HTML and JSON. The separate Tiptap
Markdown document codec is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
