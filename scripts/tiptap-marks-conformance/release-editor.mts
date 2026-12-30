import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Bold } from "vtiptap-extension-bold";
import { Blockquote } from "vtiptap-extension-blockquote";
import { Code } from "vtiptap-extension-code";
import { CodeBlock } from "vtiptap-extension-code-block";
import { Italic } from "vtiptap-extension-italic";
import { Strike } from "vtiptap-extension-strike";
import { TextAlign } from "vtiptap-extension-text-align";
import { Underline } from "vtiptap-extension-underline";
import { TaskList } from "vtiptap-extension-task-list";
import { TaskItem } from "vtiptap-extension-task-item";
import { Highlight } from "vtiptap-extension-highlight";
import { Image } from "vtiptap-extension-image";
import { Typography } from "vtiptap-extension-typography";
import { Superscript } from "vtiptap-extension-superscript";
import { Subscript } from "vtiptap-extension-subscript";
import { Link } from "vtiptap-extension-link";

export const extensions = [
  StarterKit.configure({
    bold: false,
    blockquote: false,
    code: false,
    codeBlock: false,
    italic: false,
    strike: false,
    link: false,
    underline: false,
    trailingNode: false,
  }),
  Bold,
  Blockquote,
  Code,
  CodeBlock,
  Italic,
  Strike,
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  Underline,
  TaskList,
  TaskItem.configure({ nested: true }),
  Highlight.configure({ multicolor: true }),
  Image,
  Typography,
  Superscript,
  Subscript,
  Link.extend({ inclusive: false }).configure({ openOnClick: false }),
];
const schema = getSchema(extensions);
for (const extension of extensions.slice(1)) {
  if (extension.type === "node" && !schema.nodes[extension.name])
    throw Error(extension.name);
  if (extension.type === "mark" && !schema.marks[extension.name])
    throw Error(extension.name);
}
