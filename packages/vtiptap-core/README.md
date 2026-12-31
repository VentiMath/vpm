# vtiptap-core

VPM’s in-house editor for the SimpleEditor documentation example. The API target is Tiptap 3.35.3. This is an unreleased candidate.

The extension host builds the document schema, resolves inherited options and hooks, supplies toolbar commands, and connects editor transactions to the React adapter. The editor and declarations use a single [vtiptap-pm](../vtiptap-pm) 3.35.3 host. Both module formats expose the same Editor, Extension, Mark and Node constructors.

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

Commands see a stable document and selection for each step of a chain.
This keeps a reverse selection intact when redo restores a formatting edit.
Splitting a task respects the extension's `keepOnSplit` setting. Enter
leaves the original task checked and starts the new task unchecked unless
a caller explicitly overrides the new attributes.

The [host fixture](../../scripts/tiptap-host-conformance/README.md) checks the API with the VPM view and React adapter. A clean Bun 1.5.0 trial passed the VentiMath typecheck and all 19 SimpleEditor tests. Chrome matched 352 text and selection snapshots, including undo, redo and a new edit after undo. The actual toolbar, keyboard shortcuts, nested tasks, silent replacement and a synthetic image upload worked without per-module TypeScript paths or bundler aliases.

## Existing extension peers

The current React adapter and extensions import `@tiptap/core`. In the application trial, Bun resolved that peer to the VPM Core archive via an override. The application imports the editor from `vtiptap-react`, so it needs no second direct Core installation. Pin `vtiptap-pm` and the legacy PM peer to the same new PM archive. This configuration requires both candidates. SimpleEditor has no table extension and needs no `prosemirror-tables`. Table selections are outside this package's scope.

## Performance

[Isolated benchmarks](bench/results/README.md) compare Core and its PM engine together, holding the DOM fixture, StarterKit and extensions constant. Mounting and destroying the editor took 44% less time on Node and 45% less on Bun. Silent document replacement took 25% and 48% less time, respectively. Toggling bold took 24% less time on Bun and was inconclusive on Node. These are local editor operations in a simulated DOM. They exclude application startup and browser painting.
