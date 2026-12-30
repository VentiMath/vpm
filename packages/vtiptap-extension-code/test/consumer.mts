import mark, {
  inputRegex,
  pasteRegex,
  inputRegexMatch,
  pasteRegexMatch,
  Code,
  type CodeOptions,
} from "vtiptap-extension-code";
import type { Editor, Extensions } from "@tiptap/core";
const options: CodeOptions = { HTMLAttributes: { class: "inline" } };
const installed: Extensions = [Code.configure(options)];
declare const editor: Editor;
const active: boolean = editor.isActive(mark.name);
const can: boolean = editor.can().toggleCode();
const ok: boolean = editor
  .chain()
  .focus()
  .setCode()
  .toggleCode()
  .unsetCode()
  .run();
// @ts-expect-error incorrect toolbar arguments
editor.commands.toggleCode({ color: 42 });
const rules: RegExp[] = [inputRegex, pasteRegex];
const offset: number | undefined = inputRegexMatch("test")?.index;
const tokens: string[] = pasteRegexMatch("test").map((m) => m.text);
