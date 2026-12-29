# vtiptap-extension-superscript

Format text as superscript in a Tiptap editor. The mark reads and writes
semantic `<sup>` elements, as in `x<sup>2</sup>`. Pasted spans
using `vertical-align: super` also become this mark.

```ts
import { Superscript } from "vtiptap-extension-superscript";

// Add this extension alongside the editor's existing nodes and marks.
const mark = Superscript.configure({ HTMLAttributes: { class: "index" } });
```

The editor supplies `@tiptap/core` and its ProseMirror host. Register
one instance of the mark. The toolbar can query `editor.can().toggleMark("superscript")`
and `editor.isActive("superscript")`, then run
`editor.chain().focus().toggleMark("superscript").run()`.

The extension also supplies `setSuperscript()`, `toggleSuperscript()` and
`unsetSuperscript()`. Press Control and period on Windows or Linux,
or Command and period on macOS. The host controls selection, history,
schema restrictions and attribute merging.

## Verification

The target is `@tiptap/extension-superscript` 3.35.3. The application example
uses 2.11.7 with core 2.27.2. The verified scope covers the mark in those
editor hosts. Other extensions and the editor itself have separate lifecycles.

The [first Bun measurement](bench/results/bun-initial.json) had large
differences even between runs of identical upstream code. The repeat in
the report reversed the direction of all three cases and still had noisy
controls. Neither run establishes a speed difference.

[Host and browser checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
