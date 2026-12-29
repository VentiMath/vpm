# vtiptap-extension-highlight

Add highlighting to a Tiptap editor. The unconfigured mark writes `<mark>`
with no color attribute. For a palette, enable multiple colors and pass
the chosen CSS value on each toggle.

```ts
import { Highlight } from "vtiptap-extension-highlight";

const marker = Highlight.configure({ multicolor: true });
// Register marker in the editor's extensions before using these commands.
editor.chain().focus().toggleMark("highlight", {
  color: "var(--tt-highlight-yellow)",
}).run();
const selected = editor.getAttributes("highlight").color;
editor.chain().focus().unsetMark("highlight").run();
```

The extension also supplies `setHighlight`, `toggleHighlight`,
`unsetHighlight`, `Mod-Shift-h`, and `==highlight==` rules for typing and
pasting. The host provides Tiptap core, the schema and history.

## Color handling

The editor stores the CSS variable itself so highlights can follow the
theme. On paste the mark reads `data-color` first, then the inline
background color. It emits a background and inherits the foreground.
Single colors, hex, common CSS color functions and variables are supported.
Values that would add other declarations are discarded. This check covers
the color attribute only. Applications remain responsible for their HTML
and configured attributes.

## Verification

The target is `@tiptap/extension-highlight` 3.35.3. The editor example
uses 2.11.7 with core 2.27.2. The older implementation allows extra
declarations in a color string. VPM and 3.35.3 reject that case.
The verified paths cover HTML and JSON. Markdown is outside this scope.

Checking a color on import as well as on output adds work. In the
[rotating palette benchmark](bench/results) the median attribute read
took 84 ns versus 8 ns on Node and 31 ns versus 7 ns on Bun. These
measurements cover one color read, excluding the rest of the paste event.

[Editor checks](../../scripts/tiptap-marks-conformance) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
