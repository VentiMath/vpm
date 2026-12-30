import node, {
  Blockquote,
  inputRegex,
  type BlockquoteOptions,
} from "vtiptap-extension-blockquote";
import type { Editor, Extensions } from "@tiptap/core";
const opts: BlockquoteOptions = { HTMLAttributes: { class: "quote" } };
const extensions: Extensions = [Blockquote.configure(opts)];
declare const editor: Editor;
const allowed: boolean = editor.can().toggleWrap(node.name);
const done: boolean = editor
  .chain()
  .focus()
  .setBlockquote()
  .unsetBlockquote()
  .toggleBlockquote()
  .run();
const trigger: boolean = inputRegex.test("> ");
// @ts-expect-error no extra toolbar arguments
editor.commands.toggleBlockquote("paragraph");
