import type { Extension } from "@tiptap/core";
import type { Bold } from "vtiptap-extension-bold";
import type { Blockquote } from "vtiptap-extension-blockquote";
import type {
  BulletList,
  ListItem,
  ListKeymap,
  OrderedList,
} from "vtiptap-extension-list";
import type { Code } from "vtiptap-extension-code";
import type { CodeBlock } from "vtiptap-extension-code-block";
import type { Dropcursor, UndoRedo, TrailingNode } from "vtiptap-extensions";
import type { HardBreak } from "vtiptap-extension-hard-break";
import type { Heading } from "vtiptap-extension-heading";
import type { HorizontalRule } from "vtiptap-extension-horizontal-rule";
import type { Italic } from "vtiptap-extension-italic";
import type { Link } from "vtiptap-extension-link";
import type { Paragraph } from "vtiptap-extension-paragraph";
import type { Strike } from "vtiptap-extension-strike";
import type { Underline } from "vtiptap-extension-underline";
type Setting<E extends { options: object }> = false | Partial<E["options"]>;
export interface StarterKitOptions {
  bold: Setting<typeof Bold>;
  blockquote: Setting<typeof Blockquote>;
  bulletList: Setting<typeof BulletList>;
  code: Setting<typeof Code>;
  codeBlock: Setting<typeof CodeBlock>;
  document: false;
  dropcursor: Setting<typeof Dropcursor>;
  gapcursor: false;
  hardBreak: Setting<typeof HardBreak>;
  heading: Setting<typeof Heading>;
  undoRedo: Setting<typeof UndoRedo>;
  horizontalRule: Setting<typeof HorizontalRule>;
  italic: Setting<typeof Italic>;
  listItem: Setting<typeof ListItem>;
  listKeymap: Setting<typeof ListKeymap>;
  link: Setting<typeof Link>;
  orderedList: Setting<typeof OrderedList>;
  paragraph: Setting<typeof Paragraph>;
  strike: Setting<typeof Strike>;
  text: false;
  underline: Setting<typeof Underline>;
  trailingNode: Setting<typeof TrailingNode>;
}
export declare const StarterKit: Extension<StarterKitOptions>;
export default StarterKit;
