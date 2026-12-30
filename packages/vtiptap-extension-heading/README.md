# vtiptap-extension-heading

Add headings to a Tiptap 3.35.3 editor. Use one Core instance and disable
StarterKit's built-in heading before registering this extension.

```ts
import StarterKit from "@tiptap/starter-kit"
import { Heading } from "vtiptap-extension-heading"
import { TextAlign } from "vtiptap-extension-text-align"

const extensions = [
  StarterKit.configure({ heading: false }),
  Heading,
  TextAlign.configure({ types: ["heading", "paragraph"] })
]
```

SimpleEditor shows levels 1–4 in its menu and keeps all six levels available
for imported HTML, JSON, Ctrl/Cmd+Alt+1 through 6 and hash shortcuts. Its
active heading button returns the block to a paragraph. Commands also include
`setHeading({ level: 2 })` and `toggleHeading({ level: 2 })`.

For a restricted editor, use `Heading.configure({ levels: [2, 4] })`.
Typing three hashes and a space then leaves the text alone. In Tiptap 3.35.3
that input creates H4. With levels ordered as 4, 1, 2, a single hash can
also produce H4 upstream. One input rule checks the exact enabled levels.
Use a nonempty set of levels from 1 through 6. Missing JSON levels default to
1 when enabled, otherwise to the first configured level.

The tested scope is HTML and JSON editing. Markdown document conversion
is outside this package's scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
