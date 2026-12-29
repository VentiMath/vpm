import extension, {
  Subscript,
  type SubscriptExtensionOptions,
} from "vtiptap-extension-subscript";
import type { Editor, Extensions } from "@tiptap/core";
const options: SubscriptExtensionOptions = {
  HTMLAttributes: { class: "index" },
};
const extensions: Extensions = [extension, Subscript.configure(options)];
declare const editor: Editor;
const can: boolean = editor.can().toggleSubscript();
const done: boolean = editor
  .chain()
  .focus()
  .setSubscript()
  .unsetSubscript()
  .run();
// @ts-expect-error commands take no options
editor.commands.toggleSubscript("other");
