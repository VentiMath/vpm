# vtiptap-starter-kit

A configurable editor kit for Tiptap 3.35.3. Use the default or named
`StarterKit` export with the same Core and ProseMirror instances as the editor.

```ts
import { StarterKit } from "vtiptap-starter-kit"

const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
    link: false,
    trailingNode: false,
  }),
  // Add your own link and trailing-node extensions here.
]
```

Each of the 22 entries can be disabled independently. Disable a built-in
entry when registering a customized extension of the same name. Heading
and Horizontal Rule are on by default. [Revision 2](../../docs/INSTALLATION.md#tiptap-starterkit)
pins those two archives and reuses eight earlier VPM extension URLs for
Bold, Blockquote, Code, Code Block, Italic, Link, Strike and Underline.

Revision 2 also uses [VPM Paragraph](../vtiptap-extension-paragraph),
[VPM Hard Break](../vtiptap-extension-hard-break),
[VPM Document](../vtiptap-extension-document)
and [VPM Text](../vtiptap-extension-text). The kit uses
[VPM List](../vtiptap-extension-list) for lists and keyboard editing.
[VPM Extensions](../vtiptap-extensions) provides history, cursors and optional
trailing nodes. All sixteen kit dependencies now come from VPM. Core and
PM remain shared host peers. To upgrade, change the kit URL and refresh the lockfile.

The tested scope is HTML and JSON editing, including nested lists,
independent task extensions, keyboard input and silent document replacement.
Markdown conversion is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
