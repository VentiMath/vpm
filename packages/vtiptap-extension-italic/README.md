# vtiptap-extension-italic

Adds italic formatting to Tiptap. The VentiMath example reads
`editor.isActive("italic")`, checks `editor.can().toggleMark("italic")`
and applies the mark with `editor.chain().focus().toggleMark("italic").run()`.

```ts
import StarterKit from "@tiptap/starter-kit"
import { Italic } from "vtiptap-extension-italic"

const extensions = [StarterKit.configure({ italic: false }), Italic]
```

Keep a single registration. A bundler that resolves StarterKit’s internal
Italic import to this package can leave the built-in registration enabled
and omit the extra entry. Use the same Core instance as the rest of the editor.

Ctrl/Cmd+I, `setItalic`, `toggleItalic` and `unsetItalic` use the existing
selection and history. Type or paste `*proof*` or `_proof_` at the start
of a line or after whitespace. An underscore inside `a_i_j` stays literal.

HTML accepts `em`, legacy `i` and italic CSS. Resetting `font-style` to
`normal` leaves an enclosing bold mark intact. Saved HTML uses `em`
and JSON uses `italic`.

Checked with the app's 2.27.2 mark and Core under StarterKit 2.11.7, and
with 3.35.3. The scope is editor input, HTML and JSON. The separate Tiptap
Markdown document codec is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
