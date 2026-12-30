# vtiptap-extension-text

Registers the inline text node used by Tiptap 3.35.3. StarterKit includes
this extension by default in the workspace. To register it directly,
disable the kit's copy.

```ts
import { Text } from "vtiptap-extension-text"
import StarterKit from "vtiptap-starter-kit"

const extensions = [StarterKit.configure({ text: false }), Text]
```

Text in saved JSON is literal. The editor handles HTML escaping, marks
and selection offsets. A hard break is a separate node. A code block
holds newlines in its text. Represent an empty paragraph with no children
because ProseMirror rejects empty text nodes.

The tested scope covers HTML and JSON editing, including mixed scripts,
combining characters, emoji, links and overlapping marks. It excludes
Markdown conversion.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
