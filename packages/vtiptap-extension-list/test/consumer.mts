import type { Editor, Extensions } from "@tiptap/core";
import {
  BulletList,
  OrderedList,
  ListItem,
  ListKeymap,
} from "vtiptap-extension-list";
const extensions: Extensions = [
  BulletList,
  OrderedList.configure({ keepMarks: true }),
  ListItem,
  ListKeymap.configure({ listTypes: [] }),
];
declare const editor: Editor;
const allowed: boolean = editor.can().toggleBulletList();
const used: boolean = editor.chain().focus().toggleOrderedList().run();
// @ts-expect-error the toolbar toggle accepts no arguments
editor.commands.toggleOrderedList(2);
