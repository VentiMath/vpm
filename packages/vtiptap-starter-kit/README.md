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
and Horizontal Rule are on by default. The published kit pins those two
archives and reuses eight earlier VPM extension URLs for Bold, Blockquote,
Code, Code Block, Italic, Link, Strike and Underline.

The first release uses six Tiptap 3.35.3 packages for Document, Hard Break, Paragraph, Text,
lists, cursors, history and the trailing node. Importing list and editor
tools from their shared packages avoids six forwarding packages. The kit
does not install upstream StarterKit or its ten corresponding mark and
block packages. Applications still supply Core, PM and their UI bindings.

The workspace also uses [VPM Paragraph](../vtiptap-extension-paragraph),
[VPM Hard Break](../vtiptap-extension-hard-break),
[VPM Document](../vtiptap-extension-document)
and [VPM Text](../vtiptap-extension-text). The workspace uses
[VPM List](../vtiptap-extension-list) for lists and keyboard editing.
[VPM Extensions](../vtiptap-extensions) provides history, cursors and optional
trailing nodes. All sixteen kit dependencies now come from VPM. Core and
PM remain shared host peers. These changes await a new release.

The tested scope is HTML and JSON editing, including nested lists,
independent task extensions, keyboard input and silent document replacement.
Markdown conversion is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
