import node, {
  HorizontalRule,
  type HorizontalRuleOptions,
} from "vtiptap-extension-horizontal-rule";
import type { Editor, Extensions } from "@tiptap/core";
const options: HorizontalRuleOptions = {
  HTMLAttributes: { class: "divider" },
  nextNodeType: "paragraph",
};
const items: Extensions = [HorizontalRule.configure(options)];
declare const editor: Editor;
const can: boolean = editor.can().setHorizontalRule();
const ok: boolean = editor.chain().focus().setHorizontalRule().run();
const selected: boolean = editor.isActive(node.name);
// @ts-expect-error The node type is configured on the extension.
editor.commands.setHorizontalRule("paragraph");
