# vtiptap-extension-underline

Underline text in Tiptap with the toolbar, `Mod-u` or `Mod-U`. The mark
round-trips as `<u>`. The editor supplies `@tiptap/core` and its ProseMirror
dependencies.

```ts
import { Underline } from "vtiptap-extension-underline";
import StarterKit from "@tiptap/starter-kit";

// StarterKit 3 includes Underline. Register only one copy of the mark.
const extensions = [StarterKit.configure({ underline: false }), Underline];
```

With StarterKit 2, use `[StarterKit, Underline]`. The editor can query
`editor.can().toggleMark("underline")`, check `editor.isActive("underline")`
and run `editor.chain().focus().toggleMark("underline").run()`.
The `setUnderline()`, `toggleUnderline()` and `unsetUnderline()` commands
also work on selections and at the cursor. Configure `HTMLAttributes`
to add a class or other attributes to the output.

## Scope

The target is `@tiptap/extension-underline` 3.35.3. The application uses
2.11.7 with core 2.27.2. Both hosts support the editor’s HTML and JSON
workflow. Markdown import and export are outside this scope.

When reading `text-decoration`, both reference parsers also accept
`notunderline`. VPM matches an entire CSS keyword, ignoring case, and
leaves the declaration available to other marks such as strikethrough.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
