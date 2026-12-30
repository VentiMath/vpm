import create from "./kit.cjs";
import { Extension } from "@tiptap/core";
import { Bold } from "vtiptap-extension-bold";
import { Blockquote } from "vtiptap-extension-blockquote";
import {
  BulletList,
  ListItem,
  ListKeymap,
  OrderedList,
} from "@tiptap/extension-list";
import { Code } from "vtiptap-extension-code";
import { CodeBlock } from "vtiptap-extension-code-block";
import { Document } from "@tiptap/extension-document";
import {
  Dropcursor,
  Gapcursor,
  UndoRedo,
  TrailingNode,
} from "@tiptap/extensions";
import { HardBreak } from "vtiptap-extension-hard-break";
import { Heading } from "vtiptap-extension-heading";
import { HorizontalRule } from "vtiptap-extension-horizontal-rule";
import { Italic } from "vtiptap-extension-italic";
import { Link } from "vtiptap-extension-link";
import { Paragraph } from "vtiptap-extension-paragraph";
import { Strike } from "vtiptap-extension-strike";
import { Text } from "@tiptap/extension-text";
import { Underline } from "vtiptap-extension-underline";
export const StarterKit = create(Extension, {
  Bold,
  Blockquote,
  BulletList,
  Code,
  CodeBlock,
  Document,
  Dropcursor,
  Gapcursor,
  HardBreak,
  Heading,
  UndoRedo,
  HorizontalRule,
  Italic,
  ListItem,
  ListKeymap,
  Link,
  OrderedList,
  Paragraph,
  Strike,
  Text,
  Underline,
  TrailingNode,
});
export default StarterKit;
