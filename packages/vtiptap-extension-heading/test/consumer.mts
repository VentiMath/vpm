import node, {
  Heading,
  type HeadingOptions,
  type Level,
} from "vtiptap-extension-heading";
import type { Editor, Extensions } from "@tiptap/core";
const levels: Level[] = [1, 2, 3, 4];
const opts: HeadingOptions = { levels, HTMLAttributes: { class: "section" } };
const extensions: Extensions = [Heading.configure(opts)];
declare const editor: Editor;
const can: boolean = editor
  .can()
  .toggleNode(node.name, "paragraph", { level: 2 });
const active: boolean = editor.isActive("heading", { level: 1 });
const ok: boolean = editor
  .chain()
  .focus()
  .setHeading({ level: 3 })
  .toggleHeading({ level: 3 })
  .run();
// @ts-expect-error Invalid HTML heading
editor.commands.setHeading({ level: 7 });
