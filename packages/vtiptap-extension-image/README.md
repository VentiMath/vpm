# vtiptap-extension-image

A Tiptap image node for the editor's upload and saved HTML paths.
The host application chooses the file and provides the URL. The image
extension handles the resulting document node.

```ts
import { Image } from "vtiptap-extension-image"

const extensions = [Image]
const attrs = { src: "/images/plot.png", alt: "A triangle", title: "Figure 1" }
editor.chain().focus().deleteRange({ from: pos, to: pos + 1 })
  .insertContentAt(pos, [{ type: "image", attrs }]).run()
```

Use `editor.commands.setImage(attrs)` to insert at the selection. Images
are draggable blocks by default. Set `inline: true` for inline content.
`HTMLAttributes` supplies extra attributes such as `loading: "lazy"`.
The typed shortcut accepts `![alt](https://example.org/plot.png)` with an optional quoted,
single-word title. A space or the start of a block must precede it.

The 2.11.7 extension on Core 2.27.2 persists src, alt and title. The
3.35.3 editor also persists width and height. Both schemas round-trip
through the host's HTML and JSON serializers.

Imported HTML needs an image source. Data URLs require `allowBase64: true`
even when the scheme uses mixed case or leading whitespace. This check
applies to HTML import only. Apply application URL policy to uploads,
commands, typed shortcuts and saved JSON before accepting untrusted content.

File handling, interactive resize controls, and Markdown document conversion
are outside this package's tested scope.

[Editor comparisons](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
