# vtiptap-core

VPM’s in-house editor for the SimpleEditor documentation example. The API target is Tiptap 3.35.3. This is an unreleased candidate.

The extension host builds the document schema, resolves inherited options and hooks, supplies toolbar commands, and connects editor transactions to the React adapter. It uses the consumer's shared ProseMirror modules from `@tiptap/pm`. Resolve that peer and the core peer once across all extensions. Keep imports in one module format to preserve selection and plugin identity.

```js
import { Editor } from 'vtiptap-core'
import { StarterKit } from 'vtiptap-starter-kit'

const editor = new Editor({ element, extensions: [StarterKit] })
editor.chain().setContent(saved, { emitUpdate: false })
  .setMeta('addToHistory', false).run()
editor.chain().setTextSelection({ from: 1, to: 6 }).toggleBold().run()
editor.destroy()
```

Content is trusted editor input. Validate untrusted HTML and URLs before storing or displaying them. The checked surface includes HTML and JSON loads, marks, blocks, nested lists, undo, keyboard input, paste rules and the React upload node. Collaboration, markdown, arbitrary third-party extensions and mobile input remain outside the verified scope.

## Verification

The [host fixture](../../scripts/tiptap-host-conformance/README.md) checks the API alongside the editable VPM view and the React adapter. A clean application trial on Bun 1.5.0 loaded the local archives through the existing peer names. The app typecheck, all 19 SimpleEditor tests, 93 list cases and 53 StarterKit comparisons passed. A separate Chrome interaction used the real toolbar, keyboard shortcut, undo, file chooser and silent replacement. The trial used a synthetic image and a local upload callback.

[Isolated core benchmarks](bench/results/README.md) hold the upstream ProseMirror view and VPM extensions constant. Bun took 67.5% less time to mount and destroy the test editor. The other five comparisons had too much process variation for a reliable conclusion. This does not measure end-to-end performance with the [editable view](../vprosemirror-view/README.md).
