# vtiptap-extension-subscript

Format text as subscript in a Tiptap editor. The mark reads and writes
semantic `<sub>` elements, as in `H<sub>2</sub>O`. Pasted spans
using `vertical-align: sub` also become this mark.

```ts
import { Subscript } from "vtiptap-extension-subscript";

// Add this extension alongside the editor's existing nodes and marks.
const mark = Subscript.configure({ HTMLAttributes: { class: "index" } });
```

The editor supplies `@tiptap/core` and its ProseMirror host. Register
one instance of the mark. The toolbar can query `editor.can().toggleMark("subscript")`
and `editor.isActive("subscript")`, then run
`editor.chain().focus().toggleMark("subscript").run()`.

The extension also supplies `setSubscript()`, `toggleSubscript()` and
`unsetSubscript()`. Press Control and comma on Windows or Linux,
or Command and comma on macOS. The host controls selection, history,
schema restrictions and attribute merging.

## Verification

The target is `@tiptap/extension-subscript` 3.35.3. The application example
uses 2.11.7 with core 2.27.2. The verified scope covers the mark in those
editor hosts. Other extensions and the editor itself have separate lifecycles.

[Host and browser checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
