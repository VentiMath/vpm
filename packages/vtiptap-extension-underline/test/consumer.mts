import mark, {
  Underline,
  type UnderlineOptions,
} from "vtiptap-extension-underline";
import type { Editor, Extensions } from "@tiptap/core";
const options: UnderlineOptions = { HTMLAttributes: { class: "inline" } };
const installed: Extensions = [Underline.configure(options)];
declare const editor: Editor;
const active: boolean = editor.isActive(mark.name);
const can: boolean = editor.can().toggleUnderline();
const ok: boolean = editor
  .chain()
  .focus()
  .setUnderline()
  .toggleUnderline()
  .unsetUnderline()
  .run();
// @ts-expect-error incorrect toolbar arguments
editor.commands.toggleUnderline({ color: 42 });
