import node, { Document } from "vtiptap-extension-document";
import type { Extensions, Node } from "@tiptap/core";
const spec: Node = node;
const extensions: Extensions = [Document.configure({})];
const copy: Node = Document.extend({ content: "heading block*" });
