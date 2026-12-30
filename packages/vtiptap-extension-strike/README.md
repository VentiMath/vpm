# vtiptap-extension-strike

Use strikethrough in a Tiptap editor. StarterKit includes a Strike mark,
so disable it when registering this one directly.

```ts
import StarterKit from "@tiptap/starter-kit"
import { Strike } from "vtiptap-extension-strike"

const extensions = [StarterKit.configure({ strike: false }), Strike]
```

When a bundler replaces StarterKit's Strike import, keep the built-in
registration enabled and omit the separate entry. Share one Tiptap Core.

VentiMath’s editor checks `editor.can().toggleMark("strike")` and
`editor.isActive("strike")` and runs `editor.chain().focus().toggleMark("strike").run()`.
The host also exposes `setStrike`, `toggleStrike`, `unsetStrike` and
Ctrl/Cmd+Shift+S. Type or paste `~~old answer~~` at the start of a line or
after whitespace.

HTML accepts `s`, `strike`, `del` and the CSS `line-through` keyword.
A single decoration can carry both strike and underline. Unlike the
upstream style rule, this parser ignores partial keywords such as
`var(--line-through)` and recognizes uppercase keywords. HTML saves the
mark as `s`, with configurable `HTMLAttributes`. JSON uses `strike`.

Checked with StarterKit 2.11.7 and Core and Strike 2.27.2, and with
3.35.3. The scope covers editor input, HTML and JSON. The separate
Markdown document codec is outside this scope.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
