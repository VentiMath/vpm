# vtiptap-extension-code

Format a selection as inline code with Ctrl/Cmd+E. This is the Code mark in
the editor toolbar. A standalone code block uses a separate node.

```ts
import StarterKit from "@tiptap/starter-kit"
import { Code } from "vtiptap-extension-code"

const extensions = [StarterKit.configure({ code: false }), Code]
```

If the bundler replaces StarterKit’s Code import directly, keep StarterKit’s
registration enabled and omit the extra entry. Share one Core with the host.

The toolbar calls `editor.can().toggleMark("code")` and
`editor.chain().focus().toggleMark("code").run()`. The highlight control
checks `editor.isActive("code")`. Applying code clears other marks on the
selection. The editor also exposes `setCode`, `toggleCode` and `unsetCode`.
At the end of a paragraph, the right arrow exits the mark for normal typing.

## Backtick handling

With the 2.27.2 extension, typing or pasting `π` immediately followed by
backtick-delimited text can delete the `π`. An emoji can lose a UTF-16 code
unit. The VPM finders return a range starting at the opening backtick,
preserving the prefix on both editor versions. Upstream 3.35.3 also preserves it.

Use `inputRegexMatch` and `pasteRegexMatch` for exact offsets. The legacy
`inputRegex` and `pasteRegex` exports include context and are unsuitable for
direct replacement. Single backticks delimit nonempty code. Consecutive
backticks do not open or close an inline span.

Checked with StarterKit 2.11.7 and Core and Code 2.27.2, and with 3.35.3.
The verified scope covers editing, HTML `code` elements and JSON marks.
Markdown document import and export are outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
