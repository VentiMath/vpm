# vtiptap-extension-text-align

Use the four SimpleEditor alignment buttons on headings and paragraphs.
The extension shares the host editor's selection, document and undo history.

```ts
import { TextAlign } from "vtiptap-extension-text-align";

const alignment = TextAlign.configure({ types: ["heading", "paragraph"] });
// Include alignment in the editor's extensions.
if (editor.can().setTextAlign("center")) {
  editor.chain().focus().setTextAlign("center").run();
}
```

The default and named exports are identical. Choose the node types explicitly.
The default list is empty. `alignments` defaults to left, center, right and
justify, and `defaultAlignment` starts at null. Set, unset and toggle work
across a selection spanning different blocks. Check a toolbar state with
`editor.isActive({ textAlign: "right" })`.

The shortcuts are Mod+Shift+L, E, R and J. Parsing reads inline alignment.
The extension writes `textAlign` in JSON and `text-align` in HTML. It checks
configured keywords again on output, since JSON can bypass HTML parsing.
Optional start, end and match-parent are supported. Arbitrary CSS values,
computed styles and class-based alignment are outside this scope.

The [editor checks](../../scripts/tiptap-marks-conformance) run against
2.11.7 with core 2.27.2 and 3.35.3 with the matching core. Toggle is a
current-version command. VentiMath uses set and active-state checks.
[Measurements](bench/results) · [Provenance](PROVENANCE.json)
