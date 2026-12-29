import mark, {
  Highlight,
  type HighlightOptions,
  inputRegex,
  pasteRegex,
} from "vtiptap-extension-highlight";
import type { Editor, Extensions } from "@tiptap/core";
const options: HighlightOptions = {
  multicolor: true,
  HTMLAttributes: { class: "inline" },
};
const installed: Extensions = [Highlight.configure(options)];
declare const editor: Editor;
const active: boolean = editor.isActive(mark.name);
const can: boolean = editor.can().toggleHighlight();
const ok: boolean = editor
  .chain()
  .focus()
  .setHighlight({ color: "var(--tt-highlight-blue)" })
  .toggleHighlight()
  .unsetHighlight()
  .run();
const rules: RegExp[] = [inputRegex, pasteRegex];
// @ts-expect-error incorrect toolbar arguments
editor.commands.toggleHighlight({ color: 42 });
