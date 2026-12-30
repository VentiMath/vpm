# vtiptap-extension-hard-break

Insert a line break inside a Tiptap 3.35.3 text block. The workspace kit
registers this node by default. For a custom standalone registration,
disable the kit entry first.

```ts
import StarterKit from "vtiptap-starter-kit"
import { HardBreak } from "vtiptap-extension-hard-break"

const extensions = [
  StarterKit.configure({ hardBreak: false }),
  HardBreak.configure({ keepMarks: false })
]
```

Shift+Enter, Ctrl/Cmd+Enter and `setHardBreak()` insert a `<br>` in an
ordinary paragraph. Inside code, the command first tries to exit the
block. The node round-trips as `hardBreak` in JSON and a newline in
plain text. Converting code to a paragraph uses this node for line breaks.

By default the next character keeps formatting allowed by the editor's
split policy. The break itself is unmarked. Setting `keepMarks` to false
starts the next line without inherited formatting. An explicit typing
choice takes precedence over adjacent text.

Scope covers HTML and JSON editing. Markdown conversion is excluded.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
