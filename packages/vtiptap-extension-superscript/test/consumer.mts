import extension, {
  Superscript,
  type SuperscriptExtensionOptions,
} from "vtiptap-extension-superscript";
import type { Editor, Extensions } from "@tiptap/core";
const options: SuperscriptExtensionOptions = {
  HTMLAttributes: { class: "index" },
};
const extensions: Extensions = [extension, Superscript.configure(options)];
declare const editor: Editor;
const can: boolean = editor.can().toggleSuperscript();
const done: boolean = editor
  .chain()
  .focus()
  .setSuperscript()
  .unsetSuperscript()
  .run();
// @ts-expect-error commands take no options
editor.commands.toggleSuperscript("other");
