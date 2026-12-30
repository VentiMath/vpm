import node, {
  Paragraph,
  type ParagraphOptions,
} from "vtiptap-extension-paragraph";
import type { Editor, Extensions } from "@tiptap/core";
const opts: ParagraphOptions = { HTMLAttributes: { class: "answer" } };
const extensions: Extensions = [Paragraph.configure(opts)];
declare const editor: Editor;
const allowed: boolean = editor.can().setParagraph();
const used: boolean = editor.chain().focus().setParagraph().run();
const active: boolean = editor.isActive(node.name);
// @ts-expect-error The command takes no options
editor.commands.setParagraph({ level: 1 });
