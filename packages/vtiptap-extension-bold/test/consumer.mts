import mark, {
  starInputRegex,
  starPasteRegex,
  underscoreInputRegex,
  underscorePasteRegex,
  Bold,
  type BoldOptions,
} from "vtiptap-extension-bold";
import type { Editor, Extensions } from "@tiptap/core";
const options: BoldOptions = { HTMLAttributes: { class: "inline" } };
const installed: Extensions = [Bold.configure(options)];
declare const editor: Editor;
const active: boolean = editor.isActive(mark.name);
const can: boolean = editor.can().toggleBold();
const ok: boolean = editor
  .chain()
  .focus()
  .setBold()
  .toggleBold()
  .unsetBold()
  .run();
// @ts-expect-error incorrect toolbar arguments
editor.commands.toggleBold({ color: 42 });
const rules: RegExp[] = [
  starInputRegex,
  starPasteRegex,
  underscoreInputRegex,
  underscorePasteRegex,
];
