# vtiptap-react

React 19.3 integration for SimpleEditor on Tiptap 3.35.3. The adapter owns
the React lifecycle and renders atomic upload controls in the surrounding
React tree. It re-exports the application's shared `@tiptap/core` peer.

```tsx
import { EditorContent, EditorContext, useEditor } from "vtiptap-react";
import { StarterKit } from "vtiptap-starter-kit";

export function Paper() {
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [StarterKit],
  });
  return (
    <EditorContext.Provider value={{ editor }}>
      <EditorContent editor={editor} role="presentation" />
    </EditorContext.Provider>
  );
}
```

## Application contract

- Deferred rendering returns `null` from the hook on the server and on the
  first client render. The editor attaches before the toolbar checks for
  visible controls on its first animation frame.
- `useCurrentEditor` reads the provider. Selection changes refresh the toolbar
  when transaction rerenders are enabled. Rerenders keep the same view and
  forward updates to the latest callback. Pass a dependency list to
  `useEditor` to rebuild the editor for changes to its schema or extensions.
- Load saved HTML with `editor.chain().setContent(html, { emitUpdate: false }).setMeta("addToHistory", false).run()`.
  This lets the app add its trailing paragraph silently.
- `ReactNodeViewRenderer` and `NodeViewWrapper` support atomic upload nodes.
  The wrapper remains the first child for keyboard activation. Portals retain
  context and input state. Recheck `getPos()` and node identity when an upload
  completes. A detached view returns no position.

Bind the shared `@tiptap/core` peer to [vtiptap-core](../vtiptap-core) 3.35.3
and all PM imports to the same
[vtiptap-pm](../vtiptap-pm) archive. The React host requires `react` and
`react-dom`. This scope excludes immediate creation during render, editable
content inside a React node view, floating and bubble menus, and React mark
views. See the [installation guide](../../docs/INSTALLATION.md#tiptap-editor-hosts)
for the two direct pins and the extension peer overrides.

## Evidence

The integrated editor trial passed the site typecheck and 19 editor tests
with 135 assertions. Chrome exercised the toolbar, bold shortcut, history,
nested tasks, a synthetic upload and silent replacement. The isolated
installation removed 13 upstream package names and added 12 VPM names.
It excluded tables. Consumers with a table extension need a different host.

The [isolated benchmark](bench/results) measured 25% less Node time for
parent rerenders. Toolbar selection and edit/undo times on both runtimes
and parent rerenders on Bun were inconclusive. The [checks](../../scripts/tiptap-host-conformance)
compare production and development builds in Chrome and exercise clean
and locked installs.
