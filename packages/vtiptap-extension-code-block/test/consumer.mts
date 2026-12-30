import node, {
  CodeBlock,
  backtickInputRegex,
  tildeInputRegex,
  type CodeBlockOptions,
} from "vtiptap-extension-code-block";
import type { Editor, Extensions } from "@tiptap/core";
const options: Partial<CodeBlockOptions> = {
  languageClassPrefix: "lang-",
  enableTabIndentation: true,
  tabSize: 2,
};
const extensions: Extensions = [CodeBlock.configure(options)];
declare const editor: Editor;
const can: boolean = editor.can().toggleNode(node.name, "paragraph");
const ok: boolean = editor
  .chain()
  .focus()
  .setCodeBlock({ language: "ts" })
  .toggleCodeBlock()
  .run();
const rules: RegExp[] = [backtickInputRegex, tildeInputRegex];
// @ts-expect-error A language is a string.
editor.commands.setCodeBlock({ language: 42 });
