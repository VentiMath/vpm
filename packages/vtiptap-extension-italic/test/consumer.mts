import mark, {
  starInputRegex,
  starPasteRegex,
  underscoreInputRegex,
  underscorePasteRegex,
  Italic,
  type ItalicOptions,
} from "vtiptap-extension-italic";
import type { Editor, Extensions } from "@tiptap/core";
const options: ItalicOptions = { HTMLAttributes: { class: "inline" } };
const installed: Extensions = [Italic.configure(options)];
declare const editor: Editor;
const active: boolean = editor.isActive(mark.name);
const can: boolean = editor.can().toggleItalic();
const ok: boolean = editor
  .chain()
  .focus()
  .setItalic()
  .toggleItalic()
  .unsetItalic()
  .run();
// @ts-expect-error incorrect toolbar arguments
editor.commands.toggleItalic({ color: 42 });
const rules: RegExp[] = [
  starInputRegex,
  starPasteRegex,
  underscoreInputRegex,
  underscorePasteRegex,
];
