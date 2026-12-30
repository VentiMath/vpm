import mark, {
  inputRegex,
  pasteRegex,
  Strike,
  type StrikeOptions,
} from "vtiptap-extension-strike";
import type { Editor, Extensions } from "@tiptap/core";
const options: StrikeOptions = { HTMLAttributes: { class: "inline" } };
const installed: Extensions = [Strike.configure(options)];
declare const editor: Editor;
const active: boolean = editor.isActive(mark.name);
const can: boolean = editor.can().toggleStrike();
const ok: boolean = editor
  .chain()
  .focus()
  .setStrike()
  .toggleStrike()
  .unsetStrike()
  .run();
// @ts-expect-error incorrect toolbar arguments
editor.commands.toggleStrike({ color: 42 });
const rules: RegExp[] = [inputRegex, pasteRegex];
